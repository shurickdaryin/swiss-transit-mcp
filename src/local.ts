// Local version for the Claude Code plugin: talks over stdin/stdout, with the user's own API keys. No sign-in, no cloud.
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { Env } from './env';
import { FileCache } from './file-cache';
import { createServer } from './tools';

// An optional setting left blank can arrive empty or as the unreplaced "${user_config.…}" text.
const read = (name: string) => {
  const value = process.env[name]?.trim();
  return value && !value.startsWith('${') ? value : undefined;
};
const env: Env = {
  OTD_API_KEY: read('OTD_API_KEY') ?? '', // tools then answer "No API key is configured"
  OTD_SIRI_SX_PLAN_KEY: read('OTD_SIRI_SX_PLAN_KEY'),
  OTD_SIRI_SX_REDUCED_PLAN_KEY: read('OTD_SIRI_SX_REDUCED_PLAN_KEY'),
  OTD_FORMATION_KEY: read('OTD_FORMATION_KEY'),
  OTD_FARE_KEY: read('OTD_FARE_KEY'),
};

await createServer(env, { cache: new FileCache() }).connect(new StdioServerTransport()); // stdout belongs to the protocol: log only to stderr
