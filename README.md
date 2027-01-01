# wimt

A small community for AI side projects built with React, Vite and Node’s built-in SQLite driver.

## Run locally

Use Node.js 22.13+ and npm.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Choose the avatar to change your display name. Choose **Submit project** to post your own work or credit another maker. Upvotes influence ranking. Bookmarks and follows are personal.

Nine sample projects and their discussions are added to an empty database by default. To start a separate feed without samples, use the same environment variables each time you launch it.

```sh
WIMT_DEMO=0 WIMT_DB=.data/community.sqlite npm run dev
```

The default database is `.data/wimt.sqlite`. It includes uploaded covers and private session data. Keep it outside any static file hosting and back it up privately.

## Verify

```sh
npx playwright install chromium
npm test
npm run build
npm start
```

The browser test uses an in-memory database and two isolated sessions. It uses system Chromium when installed at `/usr/bin/chromium`. The start command previews the production client with the API mounted through Vite. Serving the static build alone omits the API.

## Scope

This is a local MVP. A browser cookie identifies each visitor. Clearing cookies loses access to that profile. Sharing copies a project URL on the current host, so recipients need access to that host. Before a public launch, add recoverable accounts, moderation and abuse controls, pagination, and a production HTTP server with persistent storage.

Sample photography comes from Unsplash and demo portraits from Pravatar. Inter and Instrument Serif are served locally through Fontsource.

## Deployment

Pushes to main and manual runs on main use the GitHub Actions production environment.
The workflow tests the app, builds the client and streams the release over SSH.
The server runs `node production.js` with Node 24, a persistent `WIMT_DB` path and
`WIMT_DEMO=0`. The app serves the build and API together on port 3000 inside Docker.
Check `/healthz` for readiness. Only the server's loopback interface exposes the container.

The production environment supplies `WIMT_DEPLOY_HOST` (user@host), `WIMT_KNOWN_HOSTS`
and `WIMT_DEPLOY_KEY`. The key is restricted to the server's deployment script.
A failed startup restores the previous container. Database changes survive rollback.
