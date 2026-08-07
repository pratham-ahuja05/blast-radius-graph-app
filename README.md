# BlastRadius

BlastRadius is a full-stack **Service Dependency & Incident Blast-Radius Mapper** for engineering teams.
It models a microservice ecosystem in a graph so teams can answer:

- If service **X** fails, what breaks downstream?
- Which teams and on-call engineers should be paged?
- Which services are likely single points of failure?

---

## Why a graph database?

Blast radius analysis is naturally graph-shaped:

- variable-depth dependency traversals
- cycle-aware path walking
- shortest-path lookups
- overlap between failure impact and historical incidents

In a relational database this usually needs recursive CTEs, multiple joins, and manual cycle guards. In a graph database (CognoDB / openCypher), these are direct path patterns (`[:DEPENDS_ON*1..N]`, `shortestPath`) and are easier to express and maintain.

---

## Graph schema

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

## Repository structure

```text
backend/
  app/
    db/
    models/
    routes/
    services/
  tests/
  seed.py
  requirements.txt
frontend/
  src/
.github/workflows/
```

---

## Environment variables

### Backend (`backend/.env`)

Use `backend/.env.example` as a template:

```env
COGNODB_URI=bolt+s://<your-cognodb-endpoint>:7687
COGNODB_USER=<your-username>
COGNODB_PASSWORD=<your-password>
```

### Frontend (`frontend/.env`)

Use `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Real `.env` files are gitignored.

---

## Backend setup (FastAPI + Neo4j driver)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Run API:

```bash
uvicorn app.main:app --reload
```

Useful endpoints:

- `GET /health`
- `GET /health/db`
- `GET /api/services`
- `GET /api/blast-radius?service=api-gateway`
- `GET /api/page-list?service=api-gateway`
- `GET /api/spof`
- `GET /api/incidents/overlap?service=payment-service`
- `GET /api/path?source=web-bff&target=payments-service`

### Core query capabilities

1. **Blast radius**: variable-depth dependency traversal, grouped by hop distance.
2. **Who do I page?**: expands blast set to owning teams and on-call people.
3. **SPOF detection**: scores services by dependency concentration + missing alternate paths.
4. **Incident overlap**: compares target blast set against historically impacted services.
5. **Shortest path**: dependency route between any two services.

All Cypher is parameterized and executed via `session.run(query, params)`.

---

## Seed sample graph data

The seed script is idempotent where practical (`MERGE` + `SET`) and creates:

- ~35 services
- 10 teams
- 20 people
- multiple databases
- incidents with cause and impacted relationships
- high fan-in components
- intentional dependency cycles
- 4–5 hop chains

Run seed:

```bash
cd backend
python seed.py
```

---

## Frontend setup (React + Vite + Tailwind)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend features:

- **Dashboard layout** with simulator and SPOF tabs, responsive panels, and a clearer header
- **Outage Simulator** with simulation status, KPIs, a bounded force-directed graph, and impact insights
- Blast highlighting by hop distance plus a graph legend and fit/reset controls
- **Who do I page?** panel with hop-grouped services, teams, and on-call people
- **Single Points of Failure dashboard** with sorting, filtering, and simulator handoff actions
- Loading, empty, and error states with clearer next-step guidance

The frontend is split into small React components under `src/components/` for layout, simulator, common KPI cards, and SPOF table interactions.

---

## CognoDB Cloud connection steps

1. Create a CognoDB cloud instance.
2. Copy the Bolt endpoint (`bolt+s://...`).
3. Create/get database credentials.
4. Place them in `backend/.env` as `COGNODB_URI`, `COGNODB_USER`, `COGNODB_PASSWORD`.
5. Run `python seed.py` and then start the API.

---

## CI

A GitHub Actions workflow is provided at:

- `.github/workflows/backend-ci.yml`

It runs backend lint (`ruff`) and backend tests (`pytest`) on push and pull request changes affecting backend files.

---

## Screenshots (placeholder)

- Outage simulator view
- Blast-radius graph visualization
- SPOF dashboard
- Page-list side panel
