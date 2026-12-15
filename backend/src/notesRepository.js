const VALID_CATEGORIES = new Set(['documents', 'notes', 'snippets']);

function toNoteDto(row) {
  if (!row) return null;
  return {
    id: String(row.id),
    title: row.title,
    content: row.content,
    category: row.category,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function normalizeCategory(category) {
  return VALID_CATEGORIES.has(category) ? category : 'documents';
}

export function createNotesRepository(db) {
  const listStmt = db.prepare(
    'SELECT id, title, content, category, created_at, updated_at FROM notes ORDER BY updated_at DESC, id DESC'
  );
  const getByIdStmt = db.prepare(
    'SELECT id, title, content, category, created_at, updated_at FROM notes WHERE id = ?'
  );
  const insertStmt = db.prepare(
    'INSERT INTO notes (title, content, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
  );
  const updateStmt = db.prepare(
    'UPDATE notes SET title = ?, content = ?, category = ?, updated_at = ? WHERE id = ?'
  );
  const deleteStmt = db.prepare('DELETE FROM notes WHERE id = ?');

  return {
    findAll({ category, q } = {}) {
      let rows = listStmt.all().map(toNoteDto);

      if (category && category !== 'all') {
        rows = rows.filter((note) => note.category === category);
      }

      if (q && q.trim()) {
        const needle = q.trim().toLowerCase();
        rows = rows.filter(
          (note) =>
            note.title.toLowerCase().includes(needle) ||
            note.content.toLowerCase().includes(needle)
        );
      }

      return rows;
    },

    findById(id) {
      const numericId = Number(id);
      if (!Number.isInteger(numericId) || numericId <= 0) return null;
      return toNoteDto(getByIdStmt.get(numericId));
    },

    create({ title, content, category }) {
      const now = new Date().toISOString();
      const result = insertStmt.run(
        title.trim(),
        content,
        normalizeCategory(category),
        now,
        now
      );
      return toNoteDto(getByIdStmt.get(result.lastInsertRowid));
    },

    update(id, { title, content, category }) {
      const numericId = Number(id);
      if (!Number.isInteger(numericId) || numericId <= 0) return null;

      const existing = getByIdStmt.get(numericId);
      if (!existing) return null;

      const now = new Date().toISOString();
      updateStmt.run(
        title.trim(),
        content,
        category ? normalizeCategory(category) : existing.category,
        now,
        numericId
      );
      return toNoteDto(getByIdStmt.get(numericId));
    },

    remove(id) {
      const numericId = Number(id);
      if (!Number.isInteger(numericId) || numericId <= 0) return false;
      const result = deleteStmt.run(numericId);
      return result.changes > 0;
    }
  };
}
