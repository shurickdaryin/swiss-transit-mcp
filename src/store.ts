import { Firestore, Timestamp } from '@google-cloud/firestore';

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
  private db = new Firestore({ preferRest: true, ignoreUndefinedProperties: true });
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
