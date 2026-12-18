# CloudTrack

CloudTrack is a MERN application for IT support teams. When an outage report, its owner and the latest update live in separate messages, it is easy to miss a critical issue. CloudTrack puts each incident in a searchable queue with a priority, status, assignee and stable reference. The dashboard shows what still needs attention.

[Run locally](#run-locally) · [REST API](#rest-api) · [Verification](#verification) · [Code0 development experience](#code0-development-experience) · [Demo and interview notes](docs/interview.md)

![CloudTrack dashboard with four summary cards, status and priority charts and recent incidents](docs/screenshots/dashboard.png)

## What you can do

- Report an incident, view details, edit individual fields, mark it resolved or confirm permanent deletion.
- Search with **Ctrl+K** or **⌘K**. Press Enter from any page. The queue also updates as you type. Combine category, status, priority and unassigned filters, then share the filtered URL.
- Use quick views to find critical, open or unassigned incidents. Select a summary card, status legend or category to open the corresponding queue.
- Compare status and priority totals, category counts and reports by day. The small charts show the last 14 UTC creation dates grouped by **current** status. They do not measure transitions between states.
- Use keyboard-accessible dialogs, mobile navigation, loading indicators, retry actions and success or error messages.

The screenshots are from Chrome running the production build with 42 fictional records stored in a local MongoDB database. The application has no automatic sample-data fallback.

| [Filtered queue](docs/screenshots/incidents.png) | [Analytics](docs/screenshots/analytics.png) |
| --- | --- |
| ![Critical incidents](docs/screenshots/incidents.png) | ![Volume and category analytics](docs/screenshots/analytics.png) |

[Edit form](docs/screenshots/edit.png) · [Mobile dashboard](docs/screenshots/mobile.png)

## Architecture

| MERN layer | Role in CloudTrack | Implementation |
| --- | --- | --- |
| MongoDB | Persists incidents and reference numbers. Computes totals across all pages. | [Mongoose model](server/models/Incident.js) and [aggregation](server/controllers/stats.js) |
| Express.js | Routes HTTP requests to controllers and returns consistent JSON errors. | [Express app](server/app.js) and [routes](server/routes/incidents.js) |
| React.js | Renders the dashboard, forms and queue. Sends requests through Axios. | [React app](client/src/App.jsx) and [request hook](client/src/api.js) |
| Node.js | Runs the API, connects to the database and closes connections at shutdown. | [Server entry point](server/index.js) and [database connection](server/config/database.js) |

```mermaid
flowchart LR
  UI["React 19 + React Router<br/>Lucide icons and Recharts"] -->|Axios /api| Proxy["Vite proxy"]
  Proxy --> API["Node.js + Express 5"]
  API --> Routes["Routes and ID validation"]
  Routes --> Controllers["Controllers and field validation"]
  Controllers --> Model["Mongoose 9"]
  Model --> DB[("MongoDB")]
  Routes -. errors .-> Errors["JSON error middleware"]
  Controllers -. errors .-> Errors
  Errors -.-> API
```

Express connects to MongoDB and verifies a ping before accepting traffic. Mongoose manages timestamps and indexes. MongoDB allocates reference numbers using an atomic counter. A single aggregation computes dashboard totals, including counts for each filter option. React refreshes the queue and statistics after successful writes. Use the refresh button for changes made in other sessions.

```text
CloudTrack/
├── client/
│   ├── public/                 CloudTrack icon
│   ├── src/                    Shell, pages, charts, dialogs, Axios and CSS
│   ├── test/browser.mjs        Production UI tests with Playwright Core
│   └── vite.config.js          API proxy and build configuration
├── server/
│   ├── config/                 Connection and startup ping
│   ├── controllers/            Incident operations and statistics
│   ├── middleware/             Central error handling
│   ├── models/                 Incident schema and reference counter
│   ├── routes/                 Incident endpoints and ObjectId checks
│   ├── scripts/demo.js         Optional local sample data
│   ├── test/api.test.js        Validation and HTTP integration tests
│   ├── validation.js           Body and query allowlists
│   ├── app.js                  Express app, health and stats routes
│   └── index.js                Environment, listener and shutdown
└── docs/                       Screenshots, Code0 prompts and interview notes
```

## Run locally

Use Node.js 22.12+ with npm and a running MongoDB server or reachable Atlas cluster. Commands below use PowerShell from the repository root. If you already have a checkout, skip the clone.

```powershell
git clone https://github.com/SAIMANOJ830/CloudTrack.git
Set-Location CloudTrack
npm ci --prefix server
npm ci --prefix client
if (-not (Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
```

Configure `server/.env` privately. The example uses local MongoDB. For Atlas, put the cluster connection string with a dedicated database name in `MONGODB_URI`. Check the database user's permissions and the cluster's network access list. Keep the URI on the server and out of commits, client variables, screenshots and logs.

| Variable | Use |
| --- | --- |
| `MONGODB_URI` | Required. Example for local use is `mongodb://127.0.0.1:27017/cloudtrack`. |
| `PORT` | API port. Defaults to `5000` on `127.0.0.1`. |
| `CLIENT_ORIGIN` | Allowed direct browser origin for CORS. Defaults to `http://localhost:5173`. |
| `API_PROXY_TARGET` | Optional client terminal environment variable if the API port changes. Defaults to `http://127.0.0.1:5000`. |

Start the API in one terminal.

```powershell
npm --prefix server run dev
```

Start Vite in a second terminal.

```powershell
npm --prefix client run dev
```

Open [CloudTrack](http://localhost:5173) and check [API health](http://127.0.0.1:5000/api/health). Use `npm --prefix server start` to run without Nodemon. For a local production preview, keep the API running, build with `npm --prefix client run build` and run `npm --prefix client run preview`. A deployed SPA needs a same-origin `/api` proxy and an `index.html` fallback for client-side routes.

### Optional local demo

With MongoDB running locally, use the following in place of the normal API start command. The process environment overrides `server/.env` for this terminal. A new terminal restores the normal configuration.

```powershell
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/cloudtrack_demo'
npm --prefix server run demo
npm --prefix server start
```

The seed command accepts only an explicit loopback host and port with the database name `cloudtrack_demo`. It skips a nonempty incident collection. Data remains in MongoDB across application restarts.

## REST API

All paths are relative to `http://127.0.0.1:5000`. Send JSON with `Content-Type: application/json` for writes. Use the returned MongoDB `_id` in path parameters. The visible reference `INC-1001` corresponds to `number: 1001` and is searchable.

| Method | Path | Success |
| --- | --- | --- |
| GET | `/api/health` | `200` after a successful database ping, `503` if disconnected |
| GET | `/api/incidents` | `200` with `items`, `total`, `page` and `limit`, newest update first |
| GET | `/api/incidents/:id` | `200` with the incident |
| POST | `/api/incidents` | `201` with the created incident and a `Location` header |
| PATCH | `/api/incidents/:id` | `200` with the updated incident |
| DELETE | `/api/incidents/:id` | `204` with an empty body |
| GET | `/api/stats` | `200` with `total`, `unassigned`, maps for `status`, `priority` and `category`, plus 14 `daily` buckets |

Example creation body for `POST /api/incidents`

```json
{
  "title": "VPN sessions disconnect after sign-in",
  "description": "Remote staff lose access to the finance network within one minute.",
  "category": "Network",
  "priority": "High",
  "status": "Open",
  "assignee": "Alex Morgan"
}
```

| Field | Validation |
| --- | --- |
| `title` | Required, trimmed, 1–120 characters |
| `description` | Required, trimmed, 1–4000 characters |
| `category` | Required. Network, Hardware, Software, Security, Database, Cloud, Access or Other |
| `priority` | Low, Medium (default), High or Critical |
| `status` | Open (default), In Progress or Resolved |
| `assignee` | Optional text up to 80 characters. An empty string clears assignment. |

PATCH accepts at least one editable field. For example, send `{"status":"Resolved"}` to resolve a ticket. The server controls `_id`, `number`, `createdAt` and `updatedAt`.

`GET /api/incidents?search=vpn&priority=High&status=In%20Progress&category=Network&page=1&limit=10` combines filters. Search matches literal text in titles, descriptions, categories and assignee names case-insensitively, or an exact incident reference. Add `unassigned=true` to find tickets without owners. Page numbers start at 1 and the default page size is 10, capped at 100.

Errors return `{"message":"…"}`. Invalid fields, malformed IDs, unsupported filters and malformed JSON return `400`. Missing incidents return `404`. Bodies over 32 KB return `413`. Unexpected failures return `500` with a generic message. Health uses a separate `status` and `database` response.

## Verification

Verified with Node.js 22.13.1, npm 10.9.2, a real local MongoDB 8.3.16 process using WiredTiger, and headless Chrome. Both lockfiles also passed a fresh install in an isolated directory.

| Check | Result |
| --- | --- |
| Express startup and database health | Passed. Restarted the API and confirmed the same 42 demo records. |
| Backend tests | 11 passed, 0 skipped. Includes validation, malformed and missing IDs, CRUD, parallel reference allocation, search, filtering, pagination, aggregation, disconnected health checks and reading data after reconnecting. |
| Oxlint and Vite production build | Passed |
| Chrome production UI | Six scenarios passed. Covers failed loads, empty state, validation, creation, assignment, failed save and retry, resolution, reload, search, filters, mobile charts and navigation, delete cancellation and deletion. |
| Responsive layout | Checked dashboard and queue widths from 320 to 1440 pixels, including pagination in the populated demo. |
| Atlas | Unverified. The configured SRV host failed DNS resolution in the assessment environment. |

**End-to-end evidence.** The [browser test](client/test/browser.mjs) blocks one save request, verifies that the form retains the assignee and checks that MongoDB still shows an open ticket. After retrying, the test reads the document directly from MongoDB and confirms the assignee and In Progress status. The same ticket is resolved, reloaded and deleted through the UI.

**Bug fixed during verification.** A search containing a null character reached MongoDB and returned HTTP 500. The validator now rejects it with HTTP 400. The [API suite](server/test/api.test.js) checks the error and the running frontend proxy returned the same result.

To reproduce, use a disposable test instance that permits creation and removal of databases and install Chrome locally. Set `BROWSER_CHANNEL` to `msedge` for an installed Edge browser. Each integration suite creates a uniquely named database and drops only that database on teardown.

```powershell
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017/cloudtrack_test'
npm --prefix server test
npm --prefix client run lint
npm --prefix client run test:browser
```

The browser suite builds the client and starts its own API and preview. Without `TEST_MONGODB_URI` the server runs only its two validation tests and marks integration coverage as skipped. The browser suite requires this variable.

## Code0 development experience

**Pending manual review.** CodeZero 2.3.5 was installed in VS Code. Its chat commands were visible in the extension manifest, but this development environment could neither send a chat prompt nor retrieve a response. No Code0 suggestions have been received or incorporated. The implementation, bug fix and tests described above were completed independently.

The [five exact Code0 prompts](docs/code0.md) cover project structure, MongoDB and REST endpoints, React components, debugging and error handling, and test generation and code quality. In VS Code, run **CodeZero: Open Chat** from the command palette and send each prompt separately. The guide includes a verification procedure and an activity log for recording actual findings and decisions.

## Limitations and future work

- This is a local assessment app with no authentication or access control. Keep it on a trusted machine. Before sharing it as a service, add identity, permissions and audit history.
- Each incident has one free-text assignee. A team directory could provide consistent ownership and notifications.
- Search uses escaped substring matching. Larger deployments could use indexed text search and cursor pagination.
- The app refreshes after writes and on manual refresh. A future version could stream changes and track time spent in each status.
- Deleted records are permanent. A retention policy and recovery workflow would support operational use.
