# NoteVault (SuDuAi)

NoteVault is a web app for organizing text notes, documents, and code snippets. Create, preview, edit, and delete notes from a grid or list. Search by title or content, filter by category, and sort by name or last update.

The browser interface uses Vue 3, Tailwind CSS 4, and Lucide. An Express API handles note operations, and Node.js's built-in SQLite module stores the notes. Express serves both the interface and API when running locally or in Docker.

Try the [hosted NoteVault demo](https://suduai.vercel.app/).

## Run with Docker

Install Docker with the Compose plugin, then run these commands from a terminal.

```sh
git clone https://github.com/KaiKentt/SuDuAi.git
cd SuDuAi
docker compose up --build -d
```

Open [http://localhost:3000](http://localhost:3000). The first run seeds the database with sample notes. The `notes-data` volume keeps changes across container restarts and rebuilds. Stop the app with `docker compose down`. Adding `--volumes` also deletes the saved notes.

### Pull the published image

The [private GitHub Container Registry package](https://github.com/users/KaiKentt/packages/container/package/suduai) is available to users with package access. Use a GitHub personal access token (classic) with `read:packages` when Docker asks for a password.

```sh
docker login ghcr.io -u YOUR_GITHUB_USERNAME
docker pull ghcr.io/kaikentt/suduai:latest
docker run -d --name notevault -p 127.0.0.1:3000:3000 -v notevault-data:/app/backend/data ghcr.io/kaikentt/suduai:latest
```

Open [http://localhost:3000](http://localhost:3000). To publish a new image, run the [Publish Docker image workflow](https://github.com/KaiKentt/SuDuAi/actions/workflows/publish-image.yml) on `main`. It publishes the `latest` tag and a tag matching the full source commit SHA.

## Run with Node.js

Install Git and Node.js 22.5 or later. The Docker image uses Node.js 22.

```sh
git clone https://github.com/KaiKentt/SuDuAi.git
cd SuDuAi/backend
npm ci
npm start
```

Open [http://localhost:3000](http://localhost:3000). Run `npm run dev` from `backend/` to restart the server automatically when source files change. The frontend loads its libraries from public CDNs, so the browser needs internet access.

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port for the local Express server |
| `DB_PATH` | `backend/data/notes.db` inside the repo | Path to the SQLite database. Relative paths resolve from the process working directory. |

For example, start on port 3001 in PowerShell with `$env:PORT = '3001'; npm start`. Use the new port in your browser. To make a backup of a local database, stop the app and copy the database file. The local database is excluded from Git and Docker build contexts.

## Test the application

```sh
cd backend
npm ci
npm test
```

The suite uses a temporary in-memory database and covers the health endpoint, frontend HTML, seed data, request validation, and note creation, reading, editing, and deletion. For a running server, open [http://localhost:3000/api/health](http://localhost:3000/api/health) to check that the API is responding.

## Deploy to Vercel

Import `KaiKentt/SuDuAi` in Vercel. Keep the root directory set to the repository root and use the settings in `vercel.json`. You can also deploy from the repository root with the Vercel CLI.

```sh
npx vercel --prod
```

Vercel serves the frontend as static files and runs the Express API as a Node.js function. The hosted version is a shared demo: each function instance starts with sample notes in memory, and changes can disappear on a cold start, scaling event, or redeploy. The app has no sign-in or per-user storage. Use the local or Docker setup to keep your notes on disk. A hosted installation with durable notes requires an external database. [Vercel function filesystem documentation](https://vercel.com/docs/functions/runtimes#file-system-support)

## REST API

| Method | Path | Success | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | 200 | Returns `{"status":"ok","database":"sqlite"}` |
| GET | `/api/notes` | 200 | Lists notes, newest update first. Supports `category` and `q` filters |
| GET | `/api/notes/:id` | 200 | Gets a note by ID |
| POST | `/api/notes` | 201 | Creates a note |
| PUT | `/api/notes/:id` | 200 | Updates a note |
| DELETE | `/api/notes/:id` | 204 | Deletes a note |

Send JSON with `Content-Type: application/json` for create and update requests.

```json
{
  "title": "Launch checklist",
  "content": "Check the API, confirm the build, and publish.",
  "category": "notes"
}
```

Both `title` and `content` must contain text. Valid categories are `documents`, `notes`, and `snippets`. A new note defaults to `documents` when the category is omitted. An update keeps the current category when it is omitted. Note responses contain `id`, `title`, `content`, `category`, `createdAt`, and `updatedAt`. Invalid note data returns 400 and missing notes return 404.

## Project layout

```text
api/           Vercel API entry point
backend/src/   Express server, SQLite initialization, and note queries
backend/tests/ API integration tests
frontend/      Vue interface and browser API client
Dockerfile     Production Node.js container image
compose.yaml   Local container and persistent SQLite volume
vercel.json    Vercel build and routing settings
```
