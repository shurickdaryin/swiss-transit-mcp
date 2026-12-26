# Privacy policy

Last updated: 26 December 2026

This policy covers the **Swiss Transit plugin for Claude Code** (the `plugin` folder of this repository). The plugin runs on your
computer. Its author, Alexander Daryin, operates no server for it and receives no data from it: no analytics, no tracking, no accounts.

## What the plugin uses

- **What you look up:** the places, addresses, coordinates, times and train numbers that Claude passes to its tools. If you ask for
  prices, also whether to price for an adult, a Half Fare card or a child.
- **Your API keys** for opentransportdata.swiss.

It does not read your files, your location or the rest of your conversation.

## Where it goes

- **opentransportdata.swiss:** each lookup is sent there over an encrypted connection, together with your key. As with any website, it
  also sees your IP address. The platform is operated by SBB on behalf of the Swiss Federal Office of Transport; its own
  [terms](https://opentransportdata.swiss/en/terms-of-use/) and [privacy notice](https://opentransportdata.swiss/en/privacy-notice/) apply.
- **Claude:** results are returned to Claude Code and become part of your conversation, which Anthropic handles under its own
  [privacy policy](https://www.anthropic.com/legal/privacy).

Nothing is sent to anyone else, and nothing is sold or used for advertising.

## What is kept, and for how long

- The plugin saves no lookups. It keeps a copy of the public list of planned works in its data folder (or
  `~/.cache/swiss-transit-mcp`), because that service allows few downloads. The copy contains nothing about you, and you can delete it at any time.
- Your keys are stored by Claude Code in its credential store, not by the plugin. To remove them, uninstall the plugin, and delete the keys in the
  [API manager](https://api-manager.opentransportdata.swiss) if you no longer need them.

## Running your own server

If you deploy the server in this repository yourself, you are responsible for it. It keeps hashed sign-in tokens in your own Google Cloud
project, and Google may log requests there.

## Questions

[Open an issue](https://github.com/shurickdaryin/swiss-transit-mcp/issues). Issues are public, so leave out API keys and personal details.
Changes to this policy are published on this page, and its history is visible in the repository.
