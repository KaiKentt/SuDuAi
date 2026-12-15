import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { createNotesRepository } from './notesRepository.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, '../../frontend');

function validateNotePayload(body) {
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const content = typeof body?.content === 'string' ? body.content : '';
  const category = typeof body?.category === 'string' ? body.category.trim() : undefined;

  if (!title) {
    return { error: 'Note title is required.' };
  }
  if (!content.trim()) {
    return { error: 'Note content is required.' };
  }
  return { data: { title, content, category } };
}

export function createApp(db) {
  const app = express();
  const notesRepo = createNotesRepository(db);

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', database: 'sqlite' });
  });

  app.get('/api/notes', (req, res) => {
    const { category, q } = req.query;
    const notes = notesRepo.findAll({ category, q });
    res.json(notes);
  });

  app.get('/api/notes/:id', (req, res) => {
    const note = notesRepo.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    return res.json(note);
  });

  app.post('/api/notes', (req, res) => {
    const validation = validateNotePayload(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }
    const created = notesRepo.create(validation.data);
    return res.status(201).json(created);
  });

  app.put('/api/notes/:id', (req, res) => {
    const validation = validateNotePayload(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }
    const updated = notesRepo.update(req.params.id, validation.data);
    if (!updated) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    return res.json(updated);
  });

  app.delete('/api/notes/:id', (req, res) => {
    const deleted = notesRepo.remove(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    return res.status(204).send();
  });

  // Serve frontend static assets
  app.use(express.static(FRONTEND_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }
    return res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
  });

  app.use((err, _req, res, _next) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
