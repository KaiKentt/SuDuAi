import { createApp } from '../backend/src/app.js';
import { initDatabase } from '../backend/src/db.js';

// Each Vercel function instance owns a temporary demo database.
export default createApp(initDatabase(':memory:'));
