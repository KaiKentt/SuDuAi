import { createApp } from '../backend/src/app.js';
import { initDatabase } from '../backend/src/db.js';

// The demo database lives for the lifetime of a single Vercel function instance.
const app = createApp(initDatabase(':memory:'));

export default function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const route = url.searchParams.get('__notevault_route');
  if (route !== null) {
    url.searchParams.delete('__notevault_route');
    req.url = `/api/${route}${url.search}`;
  }
  return app(req, res);
}
