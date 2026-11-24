import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const USERS_STORE_FILE = path.join(DATA_DIR, 'users_store.json');

export interface IUser {
  name: string;
  email: string;
  role: string;
  active: boolean;
  phone?: string;
  department?: string;
  title?: string;
  createdAt: Date;
  updatedAt: Date;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readUsersFromDisk(): any[] {
  ensureDataDir();
  if (!fs.existsSync(USERS_STORE_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(USERS_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Error reading users store from disk:', err);
    return [];
  }
}

export function writeUsersToDisk(users: any[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(USERS_STORE_FILE, JSON.stringify(users, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing users store to disk:', err);
  }
}
