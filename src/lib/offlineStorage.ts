// IndexedDB wrapper for offline data storage

/** Shared contract every offline write operation must satisfy. */
export interface OfflineOperation {
  id: string;
  created_at: string;
  synced: boolean;
  /** ISO timestamp of the last sync attempt, null if never attempted. */
  last_sync_attempt?: string | null;
  /** Number of consecutive sync failures. */
  sync_retry_count?: number;
}

export interface OfflineAddress extends OfflineOperation {
  user_id: string;
  latitude: number;
  longitude: number;
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  city: string;
  region: string;
  country: string;
  building?: string;
  address_type: string;
  description?: string;
  /** Data URI or object URL for photo evidence — stored in IndexedDB, not localStorage. */
  photo_data?: string;
  /** @deprecated Use photo_data instead */
  photo_url?: string;
}

export interface OfflineIncident extends OfflineOperation {
  incident_number: string;
  description: string;
  priority: string;
  status: string;
  latitude?: number;
  longitude?: number;
  address?: string;
}

export interface OfflineUser {
  id: string;
  email: string;
  full_name?: string;
  role: string;
  last_synced: string;
}

export interface LocalUser {
  id: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'police_officer' | 'emergency_operator' | 'citizen' | 'field_agent' | 'registrar' | 'verifier';
  profile: {
    display_name?: string;
    badge_number?: string;
    unit?: string;
    rank?: string;
    created_at: string;
  };
  created_at: string;
  last_login: string;
}

export interface OfflinePoliceIncident extends OfflineOperation {
  type: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  reported_by: string;
  assigned_units?: string[];
  updated_at: string;
}

export interface OfflineUnit {
  id: string;
  name: string;
  type: 'patrol' | 'emergency' | 'special';
  status: 'available' | 'busy' | 'offline';
  members: string[];
  current_location?: {
    latitude: number;
    longitude: number;
  };
  created_at: string;
  synced: boolean;
}

class OfflineStorage {
  private dbName = 'ConnectNationOffline';
  private version = 3;
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        const transaction = (event.target as IDBOpenDBRequest).transaction!;
        const oldVersion = event.oldVersion;

        // v3 migration: add synced index to existing policeIncidents store
        if (oldVersion < 3 && db.objectStoreNames.contains('policeIncidents')) {
          const store = transaction.objectStore('policeIncidents');
          if (!store.indexNames.contains('synced')) {
            store.createIndex('synced', 'synced', { unique: false });
          }
        }

        // Create addresses store
        if (!db.objectStoreNames.contains('addresses')) {
          const addressStore = db.createObjectStore('addresses', { keyPath: 'id' });
          addressStore.createIndex('user_id', 'user_id', { unique: false });
          addressStore.createIndex('synced', 'synced', { unique: false });
        }

        // Create incidents store
        if (!db.objectStoreNames.contains('incidents')) {
          const incidentStore = db.createObjectStore('incidents', { keyPath: 'id' });
          incidentStore.createIndex('status', 'status', { unique: false });
          incidentStore.createIndex('synced', 'synced', { unique: false });
        }

        // Create users store
        if (!db.objectStoreNames.contains('users')) {
          const userStore = db.createObjectStore('users', { keyPath: 'id' });
          userStore.createIndex('email', 'email', { unique: true });
        }

        // Create cached data store
        if (!db.objectStoreNames.contains('cached_data')) {
          const cacheStore = db.createObjectStore('cached_data', { keyPath: 'key' });
          cacheStore.createIndex('expires_at', 'expires_at', { unique: false });
        }

        // New stores for full offline functionality
        if (!db.objectStoreNames.contains('localUsers')) {
          const store = db.createObjectStore('localUsers', { keyPath: 'id' });
          store.createIndex('email', 'email', { unique: true });
        }

        if (!db.objectStoreNames.contains('policeIncidents')) {
          const policeStore = db.createObjectStore('policeIncidents', { keyPath: 'id' });
          policeStore.createIndex('synced', 'synced', { unique: false });
        }

        if (!db.objectStoreNames.contains('units')) {
          db.createObjectStore('units', { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains('session')) {
          db.createObjectStore('session', { keyPath: 'key' });
        }

        if (!db.objectStoreNames.contains('offlineMaps')) {
          db.createObjectStore('offlineMaps', { keyPath: 'tileKey' });
        }
      };
    });
  }

  private async getStore(storeName: string, mode: IDBTransactionMode = 'readonly'): Promise<IDBObjectStore> {
    if (!this.db) await this.init();
    const transaction = this.db!.transaction([storeName], mode);
    return transaction.objectStore(storeName);
  }

  // Address operations
  async saveAddress(address: OfflineAddress): Promise<void> {
    const store = await this.getStore('addresses', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(address);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getAddresses(userId?: string): Promise<OfflineAddress[]> {
    const store = await this.getStore('addresses');
    return new Promise((resolve, reject) => {
      const request = userId ? store.index('user_id').getAll(userId) : store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getUnsyncedAddresses(): Promise<OfflineAddress[]> {
    // true and false are not keys IndexedDB can look up, so the 'synced'
    // index finds nothing: read them all and keep the unsent ones
    return (await this.getAddresses()).filter((a) => !a.synced);
  }

  async markAddressSynced(id: string): Promise<void> {
    const store = await this.getStore('addresses', 'readwrite');
    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const address = getRequest.result;
        if (address) {
          address.synced = true;
          const putRequest = store.put(address);
          putRequest.onsuccess = () => resolve();
          putRequest.onerror = () => reject(putRequest.error);
        } else {
          resolve();
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  // Incident operations
  async saveIncident(incident: OfflineIncident): Promise<void> {
    const store = await this.getStore('incidents', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(incident);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getIncidents(): Promise<OfflineIncident[]> {
    const store = await this.getStore('incidents');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getUnsyncedIncidents(): Promise<OfflineIncident[]> {
    return (await this.getIncidents()).filter((i) => !i.synced);
  }

  async markIncidentSynced(id: string): Promise<void> {
    const store = await this.getStore('incidents', 'readwrite');
    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const incident = getRequest.result;
        if (incident) {
          incident.synced = true;
          const putRequest = store.put(incident);
          putRequest.onsuccess = () => resolve();
          putRequest.onerror = () => reject(putRequest.error);
        } else {
          resolve();
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  // User operations
  async saveUser(user: OfflineUser): Promise<void> {
    const store = await this.getStore('users', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(user);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getUser(id: string): Promise<OfflineUser | null> {
    const store = await this.getStore('users');
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  // Generic cache operations
  async setCachedData(key: string, data: any, expiresInMs: number = 3600000): Promise<void> {
    const store = await this.getStore('cached_data', 'readwrite');
    const cacheItem = {
      key,
      data,
      created_at: Date.now(),
      expires_at: Date.now() + expiresInMs
    };
    
    return new Promise((resolve, reject) => {
      const request = store.put(cacheItem);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getCachedData(key: string): Promise<any | null> {
    const store = await this.getStore('cached_data');
    return new Promise((resolve, reject) => {
      const request = store.get(key);
      request.onsuccess = () => {
        const result = request.result;
        if (result && result.expires_at > Date.now()) {
          resolve(result.data);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async clearExpiredCache(): Promise<void> {
    const store = await this.getStore('cached_data', 'readwrite');
    const now = Date.now();
    
    return new Promise((resolve, reject) => {
      const request = store.index('expires_at').openCursor(IDBKeyRange.upperBound(now));
      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        } else {
          resolve();
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  // Local Authentication Methods
  async saveLocalUser(user: LocalUser): Promise<void> {
    const store = await this.getStore('localUsers', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(user);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getLocalUser(email: string): Promise<LocalUser | null> {
    const store = await this.getStore('localUsers');
    return new Promise((resolve, reject) => {
      const index = store.index('email');
      const request = index.get(email);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async setSessionData(session: any): Promise<void> {
    const store = await this.getStore('session', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put({ key: 'current_session', ...session });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getSessionData(): Promise<any | null> {
    const store = await this.getStore('session');
    return new Promise((resolve, reject) => {
      const request = store.get('current_session');
      request.onsuccess = () => {
        const result = request.result;
        if (result) {
          const { key, ...session } = result;
          resolve(session);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async clearSession(): Promise<void> {
    const store = await this.getStore('session', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete('current_session');
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Police Incident Methods
  async savePoliceIncident(incident: OfflinePoliceIncident): Promise<void> {
    const store = await this.getStore('policeIncidents', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(incident);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getPoliceIncidents(): Promise<OfflinePoliceIncident[]> {
    const store = await this.getStore('policeIncidents');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getUnsyncedPoliceIncidents(): Promise<OfflinePoliceIncident[]> {
    const store = await this.getStore('policeIncidents');
    return new Promise((resolve, reject) => {
      const request = store.index('synced').getAll(IDBKeyRange.only(false));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Unit Management Methods
  async saveUnit(unit: OfflineUnit): Promise<void> {
    const store = await this.getStore('units', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(unit);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getUnits(): Promise<OfflineUnit[]> {
    const store = await this.getStore('units');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Offline map tiles, where the Cache API is missing (src/lib/offlineMap.ts).
  // Saved as bytes: older iOS web views fail to store Blobs in IndexedDB.
  async saveMapTile(tileKey: string, tileData: Blob | ArrayBuffer): Promise<void> {
    const store = await this.getStore('offlineMaps', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put({ tileKey, tileData, cached_at: new Date().toISOString() });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getMapTile(tileKey: string): Promise<Blob | null> {
    const store = await this.getStore('offlineMaps');
    return new Promise((resolve, reject) => {
      const request = store.get(tileKey);
      request.onsuccess = () => {
        const data = request.result?.tileData;
        resolve(data ? (data instanceof Blob ? data : new Blob([data], { type: 'image/png' })) : null);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async hasMapTile(tileKey: string): Promise<boolean> {
    const store = await this.getStore('offlineMaps');
    return new Promise((resolve, reject) => {
      const request = store.count(tileKey);
      request.onsuccess = () => resolve(request.result > 0);
      request.onerror = () => reject(request.error);
    });
  }

  async countMapTiles(): Promise<number> {
    const store = await this.getStore('offlineMaps');
    return new Promise((resolve, reject) => {
      const request = store.count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Generic get/set methods for any store
  async get(storeName: string, key?: string): Promise<any> {
    const store = await this.getStore(storeName);
    return new Promise((resolve, reject) => {
      const request = key ? store.get(key) : store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async set(storeName: string, data: any): Promise<void> {
    const store = await this.getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = Array.isArray(data) ? 
        Promise.all(data.map(item => {
          return new Promise<void>((res, rej) => {
            const req = store.put(item);
            req.onsuccess = () => res();
            req.onerror = () => rej(req.error);
          });
        })) :
        store.put(data);
      
      if (request instanceof Promise) {
        request.then(() => resolve()).catch(reject);
      } else {
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      }
    });
  }

  // Clear all data
  async clearAll(): Promise<void> {
    if (!this.db) return;
    
    const storeNames = ['addresses', 'incidents', 'users', 'cached_data', 'localUsers', 'policeIncidents', 'units', 'session', 'offlineMaps'];
    const promises = storeNames.map(async (storeName) => {
      const store = await this.getStore(storeName, 'readwrite');
      return new Promise<void>((resolve, reject) => {
        const request = store.clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    });
    
    await Promise.all(promises);
  }
}

export const offlineStorage = new OfflineStorage();