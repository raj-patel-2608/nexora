# NEXORA Business Suite

A full-stack business management platform providing commerce, user management, document workflows, and partner API services.

## Prerequisites

- **Node.js** v22.5+ or v24+ (uses built-in `node:sqlite`)
- **npm** v10+

## Installation

Install both backend and frontend dependencies:

```bash
npm run install:all
```

Build the React frontend bundle:

```bash
npm run build:frontend
```

## Startup

### Localhost Mode (Default)

Binds to `127.0.0.1:3000`:

```bash
npm start
```

Open `http://127.0.0.1:3000` in your browser.

### LAN Access Mode

To allow access from another authorized machine on your local network:

**Windows (PowerShell):**
```powershell
$env:HOST="0.0.0.0"; $env:PORT="3000"; npm start
```

**Linux / macOS:**
```bash
HOST=0.0.0.0 PORT=3000 npm start
```

## Database Initialization & Reset

The SQLite database (`database/nexora.db`) is automatically initialized and seeded on first startup. Subsequent restarts preserve existing data.

To restore the database to its clean initial state between sessions:

```bash
npm run reset-db
```

## Project Structure

- `backend/` — Express server, REST/GraphQL APIs, SQLite database layer
- `frontend/` — React + Tailwind CSS web application
- `database/` — Persistent SQLite database (`nexora.db`)
- `uploads/` — Isolated document upload storage
- `fixtures/` — Static document templates and configuration fixtures
