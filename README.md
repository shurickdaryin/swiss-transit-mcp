# Swiss transit MCP

A personal Claude connector for Swiss public transport, on Google Cloud Run, using
[opentransportdata.swiss](https://opentransportdata.swiss).

| Tool | Source |
| --- | --- |
| `find_stops`, `plan_trip`, `stop_board`, `track_journey` | OJP 2.0 |
| `disruptions` | SIRI-SX (cached 1 min; planned works 1 h) |
| `train_formation` | Train Formation Service v2 (today only) |

## Deploy

1. In the [API manager](https://api-manager.opentransportdata.swiss) subscribe to OJP 2.0, SIRI-SX (both feeds) and Train Formation, and put the key(s) in `.dev.vars` (see `.dev.vars.example`).
2. `gcloud auth login`
3. `PROJECT=<project-id> npm run deploy`. Safe to run again after any change; it also updates the secrets.
4. `OWNER_PASSWORD=... node scripts/smoke.mjs https://<service-url>` checks the live server.

In Claude: Settings > Connectors > Add custom connector, URL `https://<service-url>/mcp`, then enter the passphrase.

It uses Cloud Run (scales to zero, at most one instance), Firestore (collection `oauth`: hashed login tokens) and Secret Manager.

## Notes

- Only Claude, ChatGPT and apps on localhost can complete the sign-in, and only with `OWNER_PASSWORD`.
- Changing `OWNER_PASSWORD` stops new sign-ins, not existing ones. To revoke those, delete the `oauth` collection.
- Free API limits: 50 requests/min and 20,000/day for OJP; 10/hour and 48/day for planned disruptions.
- `npm run dev` runs it locally on port 8791 with in-memory logins. `npm test` runs the parsers against the sample responses in the official docs.

## GA check

`plan_trip` with `ga_check: true` marks each leg `free`, `not covered` or `check` (the list does not settle it; `ga_note` says why).
The rules in `src/ga-data.json` come from the official Alliance SwissPass scope list. A new edition appears every December; refresh with:

    uvx --from pdfplumber python scripts/update-ga.py && npm test

then redeploy. Trips after the end of the list's timetable year carry a warning until this is done.
