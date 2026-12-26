import type { Disruption } from './disruptions';

/** A parsed copy of a feed that outlives the process, because the planned works feed allows only 10 downloads an hour. */
export interface FeedCopy { at: number; list: Disruption[] }
export interface FeedCache {
  get(name: string): Promise<FeedCopy | undefined>;
  put(name: string, copy: FeedCopy): Promise<void>;
}
