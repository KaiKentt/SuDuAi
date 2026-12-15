import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_DB_PATH = path.resolve(__dirname, '../data/notes.db');

const SEED_NOTES = [
  {
    title: 'System Architecture.md',
    category: 'documents',
    content:
      'Frontend: Vue.js 3 with Tailwind CSS v4.\nBackend: RESTful API built with Node.js/Express.\nDatabase: SQLite persistent storage with full CRUD endpoints (GET, POST, PUT, DELETE).',
    updated_at: '2026-12-15T22:09:00.000Z'
  },
  {
    title: 'REST API Endpoints.txt',
    category: 'notes',
    content:
      'GET /api/notes - Fetch all notes\nGET /api/notes/:id - Fetch a single note\nPOST /api/notes - Create a new note\nPUT /api/notes/:id - Update an existing note\nDELETE /api/notes/:id - Delete note by ID',
    updated_at: '2026-12-15T20:45:00.000Z'
  },
  {
    title: 'Database Schema.sql',
    category: 'snippets',
    content:
      'CREATE TABLE notes (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  title TEXT NOT NULL,\n  content TEXT NOT NULL,\n  category TEXT NOT NULL DEFAULT \'documents\',\n  created_at TEXT NOT NULL,\n  updated_at TEXT NOT NULL\n);',
    updated_at: '2026-12-15T18:30:00.000Z'
  },
  {
    title: 'UI Micro-interactions.txt',
    category: 'notes',
    content:
      'Ensure smooth 200ms hover transitions, accessible focus rings, tabular-nums for byte size metrics, and a clear confirmation dialog before deleting any note.',
    updated_at: '2026-12-14T19:20:00.000Z'
  },
  {
    title: 'Vue Fetch Helper.js',
    category: 'snippets',
    content:
      'async function fetchNotes() {\n  const response = await fetch("/api/notes");\n  if (!response.ok) throw new Error("Failed to fetch notes");\n  return await response.json();\n}',
    updated_at: '2026-12-14T14:05:00.000Z'
  }
];

/**
 * Initialize SQLite database, create schema if needed, and seed initial notes when empty.
 */
export function initDatabase(dbPath = process.env.DB_PATH || DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'documents',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  const countRow = db.prepare('SELECT COUNT(*) AS count FROM notes').get();
  if (countRow.count === 0) {
    const insertStmt = db.prepare(
      'INSERT INTO notes (title, content, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
    );
    for (const note of SEED_NOTES) {
      insertStmt.run(note.title, note.content, note.category, note.updated_at, note.updated_at);
    }
  }

  return db;
}
