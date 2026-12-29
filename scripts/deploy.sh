#!/bin/bash
# Creates or updates everything on Google Cloud. Safe to run again.
# Usage: PROJECT=my-project-id npm run deploy
set -euo pipefail
cd "$(dirname "$0")/.."
: "${PROJECT:?Set PROJECT to your Google Cloud project ID}"
REGION=${REGION:-europe-west1}
SERVICE=swiss-transit-mcp
SA="$SERVICE@$PROJECT.iam.gserviceaccount.com"
BUILDER="$SERVICE-build@$PROJECT.iam.gserviceaccount.com"
export CLOUDSDK_CORE_PROJECT=$PROJECT CLOUDSDK_CORE_DISABLE_PROMPTS=1

value() { sed -n "s/^$1=//p" .dev.vars | tail -1 | tr -d "[:space:]\"'"; }
[ -n "$(value OTD_API_KEY)" ] || { echo "OTD_API_KEY is empty in .dev.vars"; exit 1; }

echo "== APIs"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  firestore.googleapis.com secretmanager.googleapis.com

echo "== Service account and login storage"
gcloud iam service-accounts describe "$SA" >/dev/null 2>&1 ||
  gcloud iam service-accounts create "$SERVICE" --display-name="Swiss transit MCP"
gcloud firestore databases describe --database="(default)" >/dev/null 2>&1 ||
  gcloud firestore databases create --location="$REGION" --type=firestore-native
for try in 1 2 3 4 5; do # a new service account takes a few seconds to become visible
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" \
    --role=roles/datastore.user --condition=None >/dev/null && break
  [ $try = 5 ] && exit 1; sleep 4
done

echo "== Build account"
# Without this, builds run as the project's default account, which can often change everything in the project.
NEW_BUILDER=""
gcloud iam service-accounts describe "$BUILDER" >/dev/null 2>&1 || NEW_BUILDER=1
[ -z "$NEW_BUILDER" ] || gcloud iam service-accounts create "$SERVICE-build" --display-name="Swiss transit MCP (builds only)"
for try in 1 2 3 4 5; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$BUILDER" \
    --role=roles/run.builder --condition=None >/dev/null && break
  [ $try = 5 ] && exit 1; sleep 4
done
[ -z "$NEW_BUILDER" ] || { echo "Waiting for the new account's permissions to spread"; sleep 90; }

echo "== Secrets"
sync_secret() { # name id value
  gcloud secrets describe "$2" >/dev/null 2>&1 || gcloud secrets create "$2" --replication-policy=automatic
  if [ "$(gcloud secrets versions access latest --secret="$2" 2>/dev/null || true)" != "$3" ]; then
    printf '%s' "$3" | gcloud secrets versions add "$2" --data-file=-
  fi
  gcloud secrets add-iam-policy-binding "$2" --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor >/dev/null
}
SECRETS=""; PIDS=""
for NAME in OTD_API_KEY OTD_SIRI_SX_PLAN_KEY OTD_SIRI_SX_REDUCED_PLAN_KEY OTD_FORMATION_KEY OTD_FARE_KEY OWNER_PASSWORD; do
  VALUE=$(value "$NAME"); [ -n "$VALUE" ] || continue
  ID="$SERVICE-$(echo "$NAME" | tr 'A-Z_' 'a-z-')"
  sync_secret "$NAME" "$ID" "$VALUE" & PIDS="$PIDS $!"
  SECRETS="$SECRETS,$NAME=$ID:latest"
done
for PID in $PIDS; do wait "$PID"; done

echo "== Build and deploy"
NUMBER=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
URL="https://$SERVICE-$NUMBER.$REGION.run.app"
# Public at the network level because Claude calls it from outside; the app itself requires sign-in.
gcloud run deploy "$SERVICE" --source=. --region="$REGION" --service-account="$SA" --allow-unauthenticated \
  --build-service-account="projects/$PROJECT/serviceAccounts/$BUILDER" \
  --set-env-vars="PUBLIC_URL=$URL" --set-secrets="${SECRETS#,}" \
  --min-instances=0 --max-instances=1 --memory=1Gi --cpu=1 --concurrency=20 --timeout=60 --cpu-boost
# Housekeeping only: the server checks expiry itself, so a failure here must not fail the deploy.
gcloud firestore fields ttls update expiresAt --collection-group=oauth --enable-ttl --async >/dev/null 2>&1 ||
  echo "Note: could not enable automatic deletion of expired logins; run this script again later."
echo "Connector URL: $URL/mcp"
