# Asepsis Medical Transportation

A responsive non-emergency medical transportation website, public intake API and protected staff workspace. The project runs on React, Vite and TypeScript with Tailwind CSS. Express serves the API and production site, with Mongoose storing data in MongoDB.

## Local development

1. Use Node.js 22.13 or later and npm.
2. Run `npm install`.
3. Copy `.env.example` to `.env`. Leave intake off for a public-site preview.
4. Run `npm run dev` and visit `http://localhost:5173`. The Express API listens on port 3001. Vite forwards API requests to it.
5. To test intake and staff workflows, point `MONGODB_URI` to an isolated development database, generate `DATA_KEY` with `openssl rand -base64 32`, and set `INTAKE_MODE=synthetic`. Use fictional contact and trip details.

Create the first staff account from a private shell. Enter the password at the hidden prompt.

```bash
bash -c 'read -rs -p "Staff password: " staff_password; printf "\n" >&2; printf "%s\n" "$staff_password" | npm run staff:create -- admin@example.test Administrator'
```

Sign in at `/admin`. Supply the email and applicable role when creating each additional individual account. Change staff access through the database administration workflow. Deactivating a staff account invalidates its existing sessions on the next request.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite and the watched API |
| `npm run dev:web` | Start the web development server |
| `npm run dev:api` | Start the watched Express API |
| `npm test` | Run Node regression tests |
| `npm run build` | Type-check and build the frontend |
| `npm start` | Serve the production build and API |

## Environment

| Variable | Purpose |
| --- | --- |
| `PORT` | Express listen port, default 3001 |
| `SITE_ORIGIN` | Exact browser origin for mutations, canonical links and sitemap. Use an HTTPS origin in production |
| `MONGODB_URI` | MongoDB connection URI. Leave empty for a browser preview with submissions and staff sign-in closed |
| `DATA_KEY` | Base64-encoded 32-byte key for AES-256-GCM submission encryption. Keep separately from database credentials and backups |
| `INTAKE_MODE` | `off` by default, `synthetic` for development testing, or `live` for approved production |
| `PRIVACY_REVIEW_APPROVED` | Set to `true` only after the business has completed the appropriate review |
| `INTAKE_RETENTION_DAYS` | MongoDB expiration for submissions, including inline status history |
| `AUDIT_RETENTION_DAYS` | MongoDB expiration for access and sign-in audit events |
| `TRUST_PROXY_HOPS` | Exact number of trusted hops in front of Express. Keep at zero for direct local access |
| `NODE_ENV` | Set to `production` to require an HTTPS public origin, enable secure cookies and omit unpublished services |

## API

JSON success responses use `{ "data": ... }`. Errors use `{ "error": { "message": "..." } }`. Mutation requests require the configured browser Origin. Use the same origin for the frontend and API. The authoritative field definitions live in `shared/validation.mjs`.

| Method and path | Behavior |
| --- | --- |
| GET `/api/content` | Published website content, business settings and intake availability |
| POST `/api/intake/:kind` | Submit `rides`, `partners`, `careers` or `contact`. Requires an `Idempotency-Key` UUID. The same key and normalized input return the original reference |
| POST `/api/auth/login` | Accepts email and password and issues an HttpOnly staff session cookie |
| GET `/api/auth/me` | Returns current staff permissions |
| POST `/api/auth/logout` | Revokes the current session |
| GET `/api/admin/queues/:kind` | Queue summaries. Accepts `page`, `q` (reference search) and `status` |
| GET `/api/admin/records/:reference` | Returns authorized record details and status history, with a record access audit event |
| PATCH `/api/admin/records/:reference` | Applies an authorized status transition using `{ "status": "Under Review" }` |
| GET `/api/admin/content/:kind` | Lists editable entries, including drafts |
| PUT `/api/admin/content/:kind/:slug` | Validates and saves a content entry. Settings use slug `business` |

Administrators and Operations Managers can manage all queues and published content. Dispatchers can view ride records with email omitted and advance confirmed rides through dispatch. Customer Support can manage general inquiries. Status transitions and their audit entries are written in one MongoDB operation. Public intake has no record lookup endpoint.

## Publishing and production

- Run `npm run build` and deploy `dist/`, `server/`, `shared/`, and the package manifest and lockfile to a Node host with a MongoDB connection. Start with `NODE_ENV=production npm start` behind a trusted HTTPS reverse proxy. The static Sites hosting format cannot run the requested Express and Mongoose service as-is.
- Use TLS to the browser and MongoDB, encrypted storage and backups, restricted network access, managed secrets and monitoring that excludes bodies and personal information. Keep the app encryption key separate and document rotation and recovery before enabling intake. Coordinate TTL records, backups, legal holds and approved deletion processes.
- Populate verified business contact information through the dashboard. Publish only verified services, areas, jobs, fleet features, team profiles and authorized testimonials. Location coordinates support an interactive map where coverage is published. The configured office address enables Google Maps.
- Review HIPAA applicability based on business relationships and actual data flows, plus applicable federal and state privacy requirements. Document the decision and use appropriate business associate agreements when required. The source includes safeguards, and deployment requires the organization's own review. See [HHS covered entities and business associates](https://www.hhs.gov/hipaa/for-professionals/covered-entities/index.html).
- Complete role review, accessibility and browser testing, monitoring, backup recovery and a synthetic-data deployment rehearsal before enabling real submissions. Keep resume uploads disabled until an approved storage and access workflow exists.
- New inquiries appear in the appropriate staff queue. An allowlisted notification envelope in `server/notifications.mjs` provides a seam for future email and SMS providers. Configure approval, consent, recipient verification and workflows before connecting a provider. Keep trip and accessibility details inside the authenticated workspace.
- The JavaScript frontend has route-level metadata. Express returns initial canonical, Open Graph and index controls for crawlers and generates `/sitemap.xml` and `/robots.txt`. Include only published locations and services in the production sitemap.

## Illustrative photography

Built-in image generation produced the four optimized JPEGs in `public/images/`. They illustrate transportation scenarios and vehicle categories. They depict models and illustrative vehicles.

- `hero.jpg` — Premium editorial photograph of a driver beside a wheelchair passenger at a white and teal accessible van outside a modern US outpatient clinic, in soft afternoon light, with no logos, text or emergency equipment.
- `passenger.jpg` — Editorial photograph of a woman driver speaking with an older passenger using a cane at the open door of a white passenger van outside a clinic.
- `clinic.jpg` — Architectural photograph of a modern outpatient clinic drop-off with glass, cedar and landscaping.
- `van.jpg` — Editorial photograph of a white passenger minivan parked outside a modern outpatient clinic.
