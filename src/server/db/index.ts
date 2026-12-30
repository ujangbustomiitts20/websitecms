import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { getEnv } from '../config/env.js';

let dbInstance: Database.Database | null = null;
let currentDbPath: string | null = null;

export function getDb(overridePath?: string): Database.Database {
  const targetPath = path.resolve(process.cwd(), overridePath || process.env.DATABASE_PATH || getEnv().DATABASE_PATH);
  if (dbInstance && currentDbPath === targetPath && dbInstance.open) {
    return dbInstance;
  }
  if (dbInstance && dbInstance.open) {
    dbInstance.close();
  }
  const dir = path.dirname(targetPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  dbInstance = new Database(targetPath);
  dbInstance.pragma('journal_mode = WAL');
  dbInstance.pragma('foreign_keys = ON');
  dbInstance.pragma('busy_timeout = 5000');
  currentDbPath = targetPath;
  return dbInstance;
}

export function closeDb(): void {
  if (dbInstance && dbInstance.open) {
    dbInstance.close();
  }
  dbInstance = null;
  currentDbPath = null;
}

export function runInTransaction<T>(fn: (db: Database.Database) => T): T {
  const db = getDb();
  const tx = db.transaction(() => fn(db));
  return tx();
}
