# Swiss Transit

Swiss public transport in Claude Code, with live data from [opentransportdata.swiss](https://opentransportdata.swiss).
It covers trains, buses, trams and boats of all operators.

This is an unofficial project. It is not affiliated with SBB, Alliance SwissPass, opentransportdata.swiss or Anthropic.

## What you can ask

- "Next trains from Zürich HB to Zermatt, with platforms"
- "Any disruptions around Olten, including planned works?"
- "Where on the platform is the restaurant car of the next intercity from Bern to Zürich?"
- "Is the trip from Interlaken Ost to Mürren free with a GA?"
- "What does Bern to Zermatt cost with a Half Fare card?"

| Tool | What it does |
| --- | --- |
| `find_stops` | Finds stops, addresses and sights by name, or stops near coordinates |
| `plan_trip` | Plans trips with platforms, delays and notices; can show ticket prices and check GA travelcard validity |
| `stop_board` | Shows departures or arrivals at a stop |
| `track_journey` | Follows one train, bus or tram stop by stop |
| `disruptions` | Lists current incidents and planned works |
| `train_formation` | Shows where each coach stops on the platform (today's trains only) |

All tools only read data. The plugin cannot buy tickets or change anything.

## Set up

You need [Node.js](https://nodejs.org) 22 or later, a recent Claude Code, and your own free API key.

1. Register in the [API manager](https://api-manager.opentransportdata.swiss) and subscribe to **OJP 2.0**. For disruptions, coach
   positions and ticket prices, also subscribe to SIRI-SX, SIRI-SX unplanned, Train Formation and OJPFare. Each service may have its own key.
2. Install the plugin in Claude Code:

       /plugin install swiss-transit --marketplace shurickdaryin/swiss-transit-mcp

3. Enter your keys when asked, or later with `/plugin configure swiss-transit@swiss-transit-mcp`. Only the OJP 2.0 key is required.

## If something goes wrong

| Problem | What to do |
| --- | --- |
| The tools do not appear | Set the OJP 2.0 key, then run `/reload-plugins`. Check that `node --version` shows 22 or later. |
| "rejected the API key" | The key is wrong, or not subscribed to the service named in the message. Check both in the API manager. |
| "rate limit reached" | Trips and boards allow 50 requests a minute. Planned works allow 10 downloads an hour and 48 a day. |
| No coach positions | Only today's trains have them, and some trains publish none. |
| No price | Trips that start or end abroad, or have already left, usually have none. |
| A place is not found | Add the town, as in "Bern, Zytglogge". Many stations abroad are missing from the data. |

Still stuck? [Open an issue](https://github.com/shurickdaryin/swiss-transit-mcp/issues). Never include your API keys.

## Good to know

- A missing delay means that there is no live information, not that the train is on time.
- The GA check follows the official list of Alliance SwissPass, but is a guide only. Confirm with the operator when it matters.
- Ticket prices are one-way prices from a beta service and not binding. Supersaver prices are valid only on the chosen train and can sell out. A day pass can be cheaper still, so check before you buy.
- **Privacy:** your searches and key go to opentransportdata.swiss and nowhere else. See the [privacy policy](https://github.com/shurickdaryin/swiss-transit-mcp/blob/main/PRIVACY.md).
- **Licence:** the code is under the MIT licence. Timetable data comes from opentransportdata.swiss under its [terms of use](https://opentransportdata.swiss/en/terms-of-use/).
