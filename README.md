# Swiss transit MCP

Swiss public transport for Claude, with live data from [opentransportdata.swiss](https://opentransportdata.swiss):
trips, ticket prices, departures, disruptions, coach positions and where the GA travelcard is valid.

This is an unofficial project. It is not affiliated with SBB, Alliance SwissPass, opentransportdata.swiss or Anthropic.

There are two ways to use it, both with your own API keys:

- **[Claude Code plugin](#claude-code-plugin):** runs on your computer. Start here.
- **[Your own server](#your-own-server-on-google-cloud):** a connector for claude.ai, the mobile apps and ChatGPT, on your Google Cloud account.

| Tool | Source |
| --- | --- |
| `find_stops`, `plan_trip`, `stop_board`, `track_journey` | OJP 2.0 |
| ticket prices in `plan_trip` | OJPFare (beta) |
| `disruptions` | SIRI-SX (cached 1 min; planned works 1 h, kept across restarts) |
| `train_formation` | Train Formation Service v2 (today only) |

## Claude Code plugin

You need [Node.js](https://nodejs.org) 22 or later and a recent Claude Code (`claude update`).

1. Register in the [API manager](https://api-manager.opentransportdata.swiss) (free) and subscribe to **OJP 2.0**. For disruptions,
   coach positions and ticket prices, also subscribe to SIRI-SX, SIRI-SX unplanned, Train Formation and OJPFare. Each service may have its own key.
2. In Claude Code, install the plugin:

       /plugin install swiss-transit --marketplace shurickdaryin/swiss-transit-mcp

3. Enter your keys when asked, or later with `/plugin configure swiss-transit@swiss-transit-mcp`. Only the OJP 2.0 key is required.
   Claude Code keeps them in its credential store. Until that key is set, the tools do not appear.

Then ask, for example:

- "Next trains from Zürich HB to Zermatt, with platforms"
- "Any disruptions around Olten?"
- "Is the trip from Interlaken Ost to Mürren free with a GA?"
- "What does Bern to Zermatt cost with a Half Fare card?"

To update, run `claude plugin update swiss-transit@swiss-transit-mcp`.

More example questions and help with problems are in the [plugin README](plugin/README.md).

**Privacy:** your searches and key go to opentransportdata.swiss and nowhere else. See the [privacy policy](PRIVACY.md).

## Your own server on Google Cloud

1. In the [API manager](https://api-manager.opentransportdata.swiss) subscribe to OJP 2.0, SIRI-SX (both feeds), Train Formation and OJPFare, and put the key(s) in `.dev.vars` (see `.dev.vars.example`).
2. `gcloud auth login`
3. `PROJECT=<project-id> npm run deploy`. Safe to run again after any change; it also updates the secrets.
4. `node --env-file=.dev.vars scripts/smoke.mjs https://<service-url>` checks the live server. Do not type the passphrase on the command line, where the shell history keeps it.

In Claude: Settings > Connectors > Add custom connector, URL `https://<service-url>/mcp`, then enter the passphrase.

It uses Cloud Run (scales to zero, at most one instance), Firestore (collections `oauth`: hashed login tokens, `feeds`: the public list of planned works) and Secret Manager.

## Notes

- Only Claude, ChatGPT and apps on localhost can complete the sign-in, and only with `OWNER_PASSWORD`.
- Changing `OWNER_PASSWORD` stops new sign-ins, not existing ones. To revoke those, delete the `oauth` collection.
- Free API limits: 50 requests/min and 20,000/day for OJP; 50 requests/min for OJPFare; 10/hour and 48/day for planned disruptions.
- `npm run dev` runs it locally on port 8791 with in-memory logins. `npm test` runs the parsers against the sample responses in the official docs.

## GA check

`plan_trip` with `ga_check: true` marks each leg `free`, `not covered` or `check` (the list does not settle it; `ga_note` says why).
The rules in `src/ga-data.json` come from the official Alliance SwissPass scope list. A new edition appears every December; refresh with:

    uvx --from pdfplumber python scripts/update-ga.py && npm test

then run `npm run build:plugin` and redeploy. Trips after the end of the list's timetable year carry a warning until this is done.

It is a guide, not a promise: check with the operator when it matters. Thurbo and replacement buses follow assumptions noted in `src/ga.ts`.

## Ticket prices

`plan_trip` with `fares: "full"`, `"half_fare"` or `"child"` adds the normal one-way price in CHF for 1st and 2nd class,
and the supersaver price where the train still has one. Good to know:

- The service is a beta on a test system, so prices are not binding. In December 2026 they matched the published prices on every route checked.
- Supersaver prices matched sbb.ch on all ten trains compared in December 2026. They are valid only on the chosen train and can change or sell out.
- Day passes are left out, although one can be cheaper for a return trip.
- There is usually no price for trips that start or end abroad or have already left. Such trips say `no price available`.
- The service needs the stops on the way; without them it has no price for most trips.

## Development

`npm test` runs the tests. After changing `src/`, run `npm run build:plugin` and commit the `plugin` folder; raise `version` in
`plugin/.claude-plugin/plugin.json` so that users get the update. `node --env-file=.dev.vars scripts/smoke-local.mjs` calls every plugin tool with real keys (planned works only with `--planned`).

## Licence

The code is under the [MIT licence](LICENSE). Packages bundled in the plugin are listed in [THIRD_PARTY_NOTICES.txt](plugin/THIRD_PARTY_NOTICES.txt).
The data is not covered by it: timetable data, operator names and the sample responses in `test/fixtures` come from opentransportdata.swiss
([terms](https://opentransportdata.swiss/en/terms-of-use/)), and the GA rules in `src/ga-data.json` from the list published by [Alliance SwissPass](https://www.allianceswisspass.ch/awb).
