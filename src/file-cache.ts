import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gunzip, gzip } from 'node:zlib';
import type { FeedCache, FeedCopy } from './feed-cache';

/** For the local plugin: holds only the public list of notices, shared by all Claude Code sessions. */
export class FileCache implements FeedCache {
  constructor(private dir = process.env.CLAUDE_PLUGIN_DATA || join(homedir(), '.cache', 'swiss-transit-mcp')) {}
  private file = (name: string) => join(this.dir, `${name}.json.gz`);

  async get(name: string) {
    const data = await readFile(this.file(name)).catch(() => undefined);
    return data && (JSON.parse((await promisify(gunzip)(data)).toString()) as FeedCopy);
  }
  async put(name: string, copy: FeedCopy) {
    await mkdir(this.dir, { recursive: true });
    const temp = `${this.file(name)}.${process.pid}`;
    await writeFile(temp, await promisify(gzip)(JSON.stringify(copy)));
    await rename(temp, this.file(name)); // so that another session never reads half a file
  }
}
