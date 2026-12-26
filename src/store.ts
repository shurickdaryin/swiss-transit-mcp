import { Firestore, Timestamp } from '@google-cloud/firestore';
import { promisify } from 'node:util';
import { gunzip, gzip } from 'node:zlib';
import type { FeedCache, FeedCopy } from './feed-cache';

/** Small expiring key-value store for OAuth clients, codes and tokens. */
export interface Store {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: object, ttlSeconds: number): Promise<void>;
  /** Reads and deletes in one step, so only one caller can ever get the value. */
  take<T>(key: string): Promise<T | undefined>;
}

export class MemoryStore implements Store {
  private data = new Map<string, { value: object; until: number }>();
  async get<T>(key: string) {
    const hit = this.data.get(key);
    return hit && hit.until > Date.now() ? (hit.value as T) : undefined;
  }
  async put(key: string, value: object, ttlSeconds: number) {
    this.data.set(key, { value, until: Date.now() + ttlSeconds * 1000 });
  }
  async take<T>(key: string) {
    const value = await this.get<T>(key);
    this.data.delete(key);
    return value;
  }
}

export class FirestoreStore implements Store {
  // REST starts faster than gRPC, which matters when Cloud Run scales from zero.
  readonly db = new Firestore({ preferRest: true, ignoreUndefinedProperties: true });
  private doc = (key: string) => this.db.collection('oauth').doc(key);

  private read<T>(data: FirebaseFirestore.DocumentData | undefined): T | undefined {
    // Firestore's TTL cleanup can lag by a day, so expiry is always checked here.
    return data && (data.expiresAt as Timestamp).toMillis() > Date.now() ? (JSON.parse(data.value) as T) : undefined;
  }
  async get<T>(key: string) {
    return this.read<T>((await this.doc(key).get()).data());
  }
  async put(key: string, value: object, ttlSeconds: number) {
    await this.doc(key).set({ value: JSON.stringify(value), expiresAt: Timestamp.fromMillis(Date.now() + ttlSeconds * 1000) });
  }
  async take<T>(key: string) {
    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(this.doc(key));
      if (snap.exists) tx.delete(this.doc(key));
      return this.read<T>(snap.data());
    });
  }
}

/** Keeps a feed across restarts. A Firestore document holds at most 1 MB, so the packed copy is split. */
export class FirestoreFeedCache implements FeedCache {
  constructor(private db: Firestore, private partSize = 900_000) {}
  private doc = (id: string) => this.db.collection('feeds').doc(id);

  async get(name: string) {
    const head = (await this.doc(name).get()).data();
    if (!head?.parts) return undefined;
    const parts = await this.db.getAll(...Array.from({ length: head.parts }, (_, i) => this.doc(`${name}-${i}`)));
    if (parts.some((p) => p.data()?.at !== head.at)) return undefined; // replaced while reading
    return JSON.parse((await promisify(gunzip)(Buffer.concat(parts.map((p) => p.data()!.data as Buffer)))).toString()) as FeedCopy;
  }
  async put(name: string, copy: FeedCopy) {
    const packed = await promisify(gzip)(JSON.stringify(copy));
    const parts = Math.ceil(packed.length / this.partSize);
    const batch = this.db.batch(); // all or nothing
    for (let i = 0; i < parts; i++) batch.set(this.doc(`${name}-${i}`), { at: copy.at, data: packed.subarray(i * this.partSize, (i + 1) * this.partSize) });
    batch.set(this.doc(name), { at: copy.at, parts });
    await batch.commit();
  }
}
