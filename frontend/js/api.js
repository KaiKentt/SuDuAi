/**
 * RESTful API Service Layer (ES6+ async/await)
 * Communicates with the Express + SQLite backend at /api/notes.
 */
const API_BASE_URL =
  window.location.protocol === 'file:'
    ? 'http://localhost:3000/api/notes'
    : '/api/notes';

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errorBody = await response.json();
      if (errorBody?.error) message = errorBody.error;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return await response.json();
}

export const NotesApiService = {
  apiBaseUrl: API_BASE_URL,

  async getAll() {
    return await request(API_BASE_URL);
  },

  async getById(id) {
    return await request(`${API_BASE_URL}/${encodeURIComponent(id)}`);
  },

  async create(payload) {
    return await request(API_BASE_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async update(id, payload) {
    return await request(`${API_BASE_URL}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  async remove(id) {
    await request(`${API_BASE_URL}/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
    return true;
  }
};
