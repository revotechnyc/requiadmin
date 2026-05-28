# Requi SaaS Admin Frontend

Standalone React app for the Requi SaaS Admin portal (extracted from the main customer-facing app).

## Development

```bash
cd client_setup/requi_admin_frontend
npm install
npm run dev
```

Open **http://localhost:5174** (main platform stays on port 5173).

### Login (platform admin)

Uses separate API auth (`/api/v1/platform-admin/auth/login`), not customer `/auth/login`.

Default owner (seeded on API startup when env is set):

- Email: `nuvostudios99@gmail.com`
- Password: set via `PLATFORM_ADMIN_SEED_PASSWORD` in `requi-backend/.env`

After changing `.env`, restart the API: `docker-compose restart api` (or recreate so new env vars load).

## Build

```bash
npm run build
npm run preview
```

## Deployment

Deploy this build to a separate subdomain (e.g. `admin.requi.health`) with independent authentication. Do not share sessions with the customer app.
