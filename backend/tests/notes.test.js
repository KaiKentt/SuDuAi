import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { initDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';

let server;
let baseUrl;
let db;

before(async () => {
  db = initDatabase(':memory:');
  const app = createApp(db);
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  db.close();
});

describe('NoteVault REST API & Static Frontend', () => {
  it('GET /api/health returns ok status', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { status: 'ok', database: 'sqlite' });
  });

  it('GET / serves the Vue.js frontend HTML', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /NoteVault/);
    assert.match(html, /\.\/js\/app\.js/);
  });

  it('GET /api/notes returns seeded notes', async () => {
    const res = await fetch(`${baseUrl}/api/notes`);
    assert.equal(res.status, 200);
    const notes = await res.json();
    assert.ok(Array.isArray(notes));
    assert.ok(notes.length >= 5);
    assert.ok(notes[0].id);
    assert.ok(notes[0].title);
    assert.ok(notes[0].content);
  });

  it('POST /api/notes validates required fields', async () => {
    const res = await fetch(`${baseUrl}/api/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ', content: '' })
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.error);
  });

  it('supports full CRUD lifecycle: create, read, update, delete', async () => {
    // Create
    const createRes = await fetch(`${baseUrl}/api/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Integration Test Note.md',
        category: 'documents',
        content: 'Initial note content'
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.title, 'Integration Test Note.md');
    assert.equal(created.category, 'documents');
    assert.equal(created.content, 'Initial note content');

    // Read by ID
    const getRes = await fetch(`${baseUrl}/api/notes/${created.id}`);
    assert.equal(getRes.status, 200);
    const fetched = await getRes.json();
    assert.equal(fetched.id, created.id);

    // Update
    const updateRes = await fetch(`${baseUrl}/api/notes/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Updated Test Note.txt',
        category: 'notes',
        content: 'Updated note content'
      })
    });
    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.title, 'Updated Test Note.txt');
    assert.equal(updated.category, 'notes');
    assert.equal(updated.content, 'Updated note content');

    // Delete
    const deleteRes = await fetch(`${baseUrl}/api/notes/${created.id}`, {
      method: 'DELETE'
    });
    assert.equal(deleteRes.status, 204);

    // Verify deleted
    const afterDeleteRes = await fetch(`${baseUrl}/api/notes/${created.id}`);
    assert.equal(afterDeleteRes.status, 404);
  });
});
