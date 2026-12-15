import { initDatabase } from './db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 3000;

const db = initDatabase();
const app = createApp(db);

app.listen(PORT, () => {
  console.log(`NoteVault server running at http://localhost:${PORT}`);
});
