# BlastRadius

> A full-stack **Service Dependency & Incident Blast-Radius Mapper** for engineering teams.

BlastRadius models a microservice ecosystem as a graph, giving teams instant answers to the questions that matter during an outage:

- If service **X** fails, what breaks downstream?
- Which teams and on-call engineers should be paged?
- Which services are likely single points of failure?

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white&style=flat-square)
![FastAPI](https://img.shields.io/badge/FastAPI-0.116-009688?logo=fastapi&logoColor=white&style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white&style=flat-square)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white&style=flat-square)
![Neo4j Driver](https://img.shields.io/badge/Neo4j_Driver-5.28-4581C3?logo=neo4j&logoColor=white&style=flat-square)
![CognoDB](https://img.shields.io/badge/CognoDB-0.1-4A154B?logo=neo4j&logoColor=white&style=flat-square)

---

## 📋 Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Why a Graph Database?](#why-a-graph-database)
- [Graph Schema](#graph-schema)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Running the Project](#running-the-project)
- [API Reference](#api-reference)
- [Core Graph Queries](#core-graph-queries)
- [Screenshots](#screenshots)
- [Architecture Decisions](#architecture-decisions)
- [Performance Notes](#performance-notes)
- [Future Improvements](#future-improvements)
- [Deployment](#deployment)
- [CI/CD](#cicd)
- [Troubleshooting](#troubleshooting)
- [License](#license)
- [Author](#author)

---

## ✨ Features

- **Outage Simulator** — pick a root service and instantly compute its blast radius, grouped by dependency hop distance.
- **Who do I page?** — expand the blast set to owning teams, on-call people, and their contact channels.
- **Single Points of Failure (SPOF) dashboard** — score services by dependency concentration and missing alternate paths, with sorting, filtering, and simulator handoff.
- **Incident overlap analysis** — compare a service's blast set against historically impacted services to spot recurring blast-zone patterns.
- **Shortest path lookup** — find the dependency route between any two services.
- **Interactive graph visualization** — bounded force-directed graph with hop-distance coloring, a legend, and fit/reset controls.
- **Rich UI states** — loading, empty, and error states with clear next-step guidance.

---

## 🏗 Architecture

```mermaid
flowchart LR
    U[User] --> R[React Frontend<br/>Vite + Tailwind CSS]
    R -->|REST / JSON| F[FastAPI Backend]
    F --> N[Neo4j Driver]
    N -->|Bolt protocol| C[CognoDB<br/>Graph Database]
```

The frontend (React + Vite + Tailwind) communicates with the FastAPI backend over a REST API. The backend translates requests into parameterized Cypher queries, executed through the official Neo4j driver against a CognoDB graph database.

---

## 🧠 Why a Graph Database?

Blast-radius analysis is naturally graph-shaped. The core questions — *"what does this service transitively depend on?"* and *"what is the shortest alternative path?"* — are **path problems**, not table problems.

In a relational database, answering these questions typically requires:

- Recursive **common table expressions** (CTEs) with carefully managed depth limits;
- Multiple self-joins across a dependency table;
- Manual **cycle guards** to avoid infinite recursion;
- Complex, hard-to-maintain queries for even simple reachability.

A graph database expresses the same logic directly as patterns:

- **Variable-depth traversal** — `[:DEPENDS_ON*1..N]`
- **Cycle-aware path walking** — `single(m IN nodes(p) WHERE m = n)`
- **Shortest-path lookup** — `shortestPath((a)-[:DEPENDS_ON*..15]->(b))`

This keeps the queries shorter, more readable, and easier to maintain. Because the data model mirrors the domain model (services, dependencies, ownership, incidents), the graph is both the source of truth *and* the query engine; no translation layer is required.

---

## 📐 Graph Schema

```mermaid
erDiagram
    Service {
        string name
        string description
        string criticality
        string on_call_team
    }
    Team {
        string name
        string slack_channel
    }
    Person {
        string name
        string role
        string email
    }
    Incident {
        string id
        string title
        string severity
        string started_at
        string resolved_at
        string status
    }
    Database {
        string name
        string type
    }

    Service ||--o{ Service : DEPENDS_ON
    Service ||--o{ Database : DEPENDS_ON
    Service }o--|| Team : OWNED_BY
    Person }o--|| Team : MEMBER_OF
    Person }o--o{ Service : ON_CALL_FOR
    Incident }o--|| Service : CAUSED
    Incident }o--o{ Service : IMPACTED
```

---

## 📁 Project Structure

```text
blast-radius-graph-app/
├── .github/workflows/
│   └── backend-ci.yml          # Lint + test pipeline
├── backend/
│   ├── app/
│   │   ├── db/
│   │   │   ├── neo4j_client.py # Driver setup, retries, TLS workaround
│   │   │   └── queries.py      # Parameterized Cypher queries + indexes
│   │   ├── models/
│   │   │   └── schemas.py      # API response envelope
│   │   ├── routes/
│   │   │   └── api.py          # REST endpoints
│   │   ├── services/
│   │   │   └── graph_service.py# Business logic over the graph
│   │   └── main.py             # FastAPI app, CORS, error handlers
│   ├── tests/
│   │   └── test_api.py         # API tests (pytest)
│   ├── seed.py                 # Idempotent sample-data loader
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/         # Reusable KPI cards
│   │   │   ├── layout/         # App shell/navigation
│   │   │   ├── simulator/      # Simulator panels + graph + status
│   │   │   └── spof/           # SPOF table
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js          # Dev proxy → localhost:8000
└── README.md
```

---

## 🚀 Installation

### Prerequisites

- Python 3.10+
- Node.js 18+
- A CognoDB cloud instance (see [Database Setup](#database-setup))

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
```

### Environment Variables

**Backend** (`backend/.env`)

Use `backend/.env.example` as a template:

```env
COGNODB_URI=bolt+s://<your-cognodb-endpoint>:7687
COGNODB_USER=<your-username>
COGNODB_PASSWORD=<your-password>
```

**Frontend** (`frontend/.env`)

Use `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:8000
```

> Real `.env` files are gitignored. The frontend defaults to a relative API base so the Vite dev proxy handles requests; set `VITE_API_BASE_URL` to an absolute URL for other deployments if needed.

### Database Setup (CognoDB)

1. Create a CognoDB cloud instance.
2. Copy the Bolt endpoint (`bolt+s://...`).
3. Create or retrieve database credentials.
4. Place them in `backend/.env` as `COGNODB_URI`, `COGNODB_USER`, and `COGNODB_PASSWORD`.
5. Run `python seed.py`, then start the API.

### Seed Sample Graph Data

The seed script is **idempotent** where practical (`MERGE` + `SET`) and creates:

- ~35 services
- 10 teams
- 20 people
- Multiple databases
- Incidents with cause and impacted relationships
- High fan-in components
- Intentional dependency cycles
- 4–5 hop chains

```bash
cd backend
python seed.py
```

---

## ▶️ Running the Project

**Backend** (from `backend/`):

```bash
uvicorn app.main:app --reload
```

**Frontend** (from `frontend/`, in a separate terminal):

```bash
npm run dev
```

The Vite dev server proxies `/api` requests to `http://localhost:8000`, so the two services work together out of the box.

---

## 🔌 API Reference

All responses use a consistent envelope: `{ "success": bool, "data": ..., "error": ... }`.

| Endpoint | Method | Description |
| --- | --- | --- |
| `/health` | `GET` | Service health check. |
| `/health/db` | `GET` | Checks database connectivity; returns `503` if unreachable. |
| `/api/services` | `GET` | List all services. |
| `/api/blast-radius?service={name}` | `GET` | Transitive blast radius, grouped by hop distance. |
| `/api/page-list?service={name}` | `GET` | Owning teams and on-call people for the blast set. |
| `/api/spof` | `GET` | Ranked single points of failure with fragility scores and risk levels. |
| `/api/incidents/overlap?service={name}` | `GET` | Overlap between the blast set and historically impacted services. |
| `/api/path?source={a}&target={b}` | `GET` | Shortest dependency path between two services. |

---

## 🔍 Core Graph Queries

1. **Blast radius** — performs a variable-depth dependency traversal (`[:DEPENDS_ON*1..10]`) and groups affected services by their minimum hop distance.
2. **Who do I page?** — expands the blast set to the owning team and on-call person for every impacted service, including contact channels.
3. **SPOF detection** — scores each service by dependency fan-in and the absence of alternate paths, producing a fragility score and risk level.
4. **Incident overlap** — compares a target service's blast set against services impacted by historical incidents to surface recurring blast-zone patterns.
5. **Shortest path** — finds the dependency route between any two services using `shortestPath`.

All Cypher is **parameterized** and executed via `session.run(query, params)`.

---

## 🖼 Screenshots

| | |
| --- | --- |
| Outage simulator | SPOF dashboard |
| ![Outage simulator](docs/images/simulator.png) | ![SPOF dashboard](docs/images/spof.png) |
| Blast-radius graph | Page-list side panel |
| ![Blast-radius graph](docs/images/graph.png) | ![Dashboard](docs/images/dashboard.png) |

> Placeholders — add real screenshots under `docs/images/` to replace them.

---

## 🧭 Architecture Decisions

- **Why FastAPI?** — FastAPI gives async support, automatic OpenAPI documentation, and Pydantic-based validation out of the box. It is lightweight, fast, and well suited to a query-oriented backend that marshals graph results into JSON.
- **Why React?** — React's component model fits a UI split into distinct, interactive panels (simulator, graph, SPOF table). With Vite, the setup is fast, and `react-force-graph` provides a ready-made force-directed visualization.
- **Why a Graph Database?** — See [Why a Graph Database?](#why-a-graph-database). The dependency model is inherently graph-shaped, and graph databases express variable-depth traversal, cycle detection, and shortest-path queries directly.
- **Why parameterized Cypher queries?** — All queries pass values via `params` to `session.run(query, params)`. This prevents Cypher injection and keeps the query templates reusable and safe.

---

## ⚡ Performance Notes

- **Variable-depth traversals** — `[:DEPENDS_ON*1..10]` bounds traversal depth while supporting arbitrarily deep chains.
- **`shortestPath`** — Fastest-path lookups are delegated to the graph engine rather than computed in application code.
- **`MERGE` for idempotent seeding** — the seed script uses `MERGE` + `SET` so it can be re-run safely without duplicating nodes or relationships.
- **Indexed lookups** — the schema creates unique constraints on `Service.name`, `Team.name`, `Person.email`, `Incident.id`, and `Database.name`, plus indexes on `Service.criticality` and `Incident.status`, to accelerate lookups and traversals.

---

## 🔮 Future Improvements

- **Authentication** — add login/API-key auth to secure the API.
- **Role-Based Access Control (RBAC)** — scope data access by team or role.
- **Live incident ingestion** — connect incident sources (e.g., PagerDuty) for real-time data.
- **Kubernetes integration** — auto-discover services and dependencies from a cluster.
- **Prometheus integration** — export metrics and drive alerting.
- **Real-time graph updates** — push updates to the UI via WebSockets.
- **Metrics dashboard** — visualize performance and reliability metrics over time.

---

## ☁️ Deployment

### Frontend (Vercel)

1. Push the repository to GitHub and import the `frontend/` directory into Vercel.
2. Set build command to `npm run build` and output directory to `dist`.
3. Add the environment variable `VITE_API_BASE_URL` pointing to your deployed backend URL.

### Backend (Render / Railway)

1. Create a new service from the repository root or the `backend/` directory.
2. Set the start command to `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
3. Add environment variables: `COGNODB_URI`, `COGNODB_USER`, `COGNODB_PASSWORD`.
4. Ensure the backend is reachable by the frontend (configure CORS/system-based origins as needed).

### CognoDB

1. Provision a CognoDB instance in your region of choice.
2. Note the Bolt endpoint and credentials.
3. Reference them via the backend environment variables above.

---

## 🔄 CI/CD

A GitHub Actions workflow is provided at `.github/workflows/backend-ci.yml`. It runs on every push and pull request affecting backend files:

- **Lint** — `ruff`
- **Tests** — `pytest`

The workflow keeps the backend free of style violations and regressions before changes are merged.

---

## 🛠 Troubleshooting

### CognoDB connection issues

- **Symptoms** — `/health/db` returns `503`, or the API returns `Database unavailable`.
- Ensure `COGNODB_URI`, `COGNODB_USER`, and `COGNODB_PASSWORD` are set correctly in `backend/.env`.
- Confirm the instance is running and the Bolt endpoint is reachable from your network/region.

### Environment variables

- **Symptom** — `DBConfigError: Missing CognoDB credentials`.
- Verify `.env` files exist and are named exactly `.env` (not `.env.local` or `.env.example`).
- Confirm the frontend `VITE_API_BASE_URL` points to the backend (or is left empty to use the dev proxy).

### CORS

- **Symptom** — browser requests to the API are blocked by CORS.
- The backend currently allows all origins (`allow_origins=["*"]`). For production, restrict this to your frontend domain.

### TLS certificate problems

- **Symptom** — connection fails with a certificate verification error.
- The backend driver includes a workaround for an expired CognoDB TLS certificate: it converts `bolt+s://` to `neo4j://` and trusts all certificates. **Revert this once the certificate is renewed** — keep `bolt+s://` and remove `TRUST_ALL_CERTIFICATES` in `backend/app/db/neo4j_client.py`.

---

## 📄 License

This project is licensed under the terms found in the repository's `LICENSE` file. (Add a license file if none exists yet.)

---

## 👤 Author

**BlastRadius** is maintained by the contributors of this repository.

---

> **Note:** Screenshots, a license file, and `.env.example` templates referenced above are placeholders to be filled in as the project matures.
