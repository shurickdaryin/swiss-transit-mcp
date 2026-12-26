import { t as __esmMin } from "./lib/rolldown-runtime.mjs";
import { i as init_stdio, r as StdioServerTransport } from "./lib/mcp-sdk2.mjs";
import { i as init_file_cache, n as init_tools, r as FileCache, t as createServer } from "./lib/tools.mjs";

// src/local.ts
var read, env;
function init_local() {
	return (init_local = __esmMin((async () => {
		init_stdio();
		init_file_cache();
		init_tools();
		read = (name) => {
			const value = process.env[name]?.trim();
			return value && !value.startsWith("${") ? value : void 0;
		};
		env = {
			OTD_API_KEY: read("OTD_API_KEY") ?? "",
			OTD_SIRI_SX_PLAN_KEY: read("OTD_SIRI_SX_PLAN_KEY"),
			OTD_SIRI_SX_REDUCED_PLAN_KEY: read("OTD_SIRI_SX_REDUCED_PLAN_KEY"),
			OTD_FORMATION_KEY: read("OTD_FORMATION_KEY"),
			OTD_FARE_KEY: read("OTD_FARE_KEY")
		};
		await createServer(env, { cache: new FileCache() }).connect(new StdioServerTransport());
	})))();
}

await init_local();
export {  };