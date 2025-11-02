
import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Invoice, Settings } from '../types';
import { DEFAULT_SETTINGS } from '../constants';

const DB_NAME = 'InvoiceMeDB';
const DB_VERSION = 1;
const INVOICES_STORE = 'invoices';
const SETTINGS_STORE = 'settings';

interface MyDB extends DBSchema {
  [INVOICES_STORE]: {
    key: string;
    value: Invoice;
    indexes: { 'by-invoiceNumber': string };
  };
  [SETTINGS_STORE]: {
    key: string;
    value: Settings;
  };
}

let dbPromise: Promise<IDBPDatabase<MyDB>>;

const initDB = () => {
  if (!dbPromise) {
    dbPromise = openDB<MyDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(INVOICES_STORE)) {
          const store = db.createObjectStore(INVOICES_STORE, { keyPath: 'id' });
          store.createIndex('by-invoiceNumber', 'invoiceNumber');
        }
        if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
          db.createObjectStore(SETTINGS_STORE, { keyPath: 'theme' });
        }
      },
    });
  }
  return dbPromise;
};

// Invoice operations
export const getAllInvoices = async (): Promise<Invoice[]> => {
  const db = await initDB();
  return db.getAll(INVOICES_STORE);
};

export const getInvoiceById = async (id: string): Promise<Invoice | undefined> => {
  const db = await initDB();
  return db.get(INVOICES_STORE, id);
};

export const addInvoice = async (invoice: Invoice): Promise<string> => {
  const db = await initDB();
  return db.add(INVOICES_STORE, invoice);
};

export const updateInvoice = async (invoice: Invoice): Promise<string> => {
  const db = await initDB();
  return db.put(INVOICES_STORE, invoice);
};

export const deleteInvoice = async (id: string): Promise<void> => {
  const db = await initDB();
  return db.delete(INVOICES_STORE, id);
};

// Settings operations
export const getSettings = async (): Promise<Settings> => {
  const db = await initDB();
  const settingsArray = await db.getAll(SETTINGS_STORE);
  if (settingsArray.length > 0) {
    return settingsArray[0];
  }
  // If no settings, save and return default
  await db.put(SETTINGS_STORE, DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
};

export const saveSettings = async (settings: Settings): Promise<string> => {
  const db = await initDB();
  // Since there's only one settings object, we can clear and put
  await db.clear(SETTINGS_STORE);
  return db.put(SETTINGS_STORE, settings);
};
