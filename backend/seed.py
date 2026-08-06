"""Idempotent seed script for BlastRadius sample graph."""

from __future__ import annotations

from app.db.neo4j_client import close_driver, run_query
from app.db.queries import CREATE_CONSTRAINTS_AND_INDEXES

TEAMS = [
    {"name": "Platform", "slack_channel": "#team-platform"},
    {"name": "Payments", "slack_channel": "#team-payments"},
    {"name": "Orders", "slack_channel": "#team-orders"},
    {"name": "Identity", "slack_channel": "#team-identity"},
    {"name": "Search", "slack_channel": "#team-search"},
    {"name": "Data", "slack_channel": "#team-data"},
    {"name": "Fulfillment", "slack_channel": "#team-fulfillment"},
    {"name": "Comms", "slack_channel": "#team-comms"},
    {"name": "Risk", "slack_channel": "#team-risk"},
    {"name": "Observability", "slack_channel": "#team-observability"},
]

PEOPLE = [
    {"name": "Ava Kim", "role": "SRE", "email": "ava.kim@example.com", "team": "Platform"},
    {"name": "Leo Patel", "role": "Backend Engineer", "email": "leo.patel@example.com", "team": "Payments"},
    {"name": "Noah Singh", "role": "Staff Engineer", "email": "noah.singh@example.com", "team": "Orders"},
    {"name": "Mia Chen", "role": "Engineer", "email": "mia.chen@example.com", "team": "Identity"},
    {"name": "Ethan Roy", "role": "ML Engineer", "email": "ethan.roy@example.com", "team": "Search"},
    {"name": "Sofia Diaz", "role": "Data Engineer", "email": "sofia.diaz@example.com", "team": "Data"},
    {"name": "Liam Rao", "role": "Engineer", "email": "liam.rao@example.com", "team": "Fulfillment"},
    {"name": "Olivia Park", "role": "Engineer", "email": "olivia.park@example.com", "team": "Comms"},
    {"name": "Arjun Nair", "role": "Security Engineer", "email": "arjun.nair@example.com", "team": "Risk"},
    {"name": "Emma Zhao", "role": "SRE", "email": "emma.zhao@example.com", "team": "Observability"},
    {"name": "Grace Brown", "role": "On-call Engineer", "email": "grace.brown@example.com", "team": "Platform"},
    {"name": "Henry Liu", "role": "On-call Engineer", "email": "henry.liu@example.com", "team": "Payments"},
    {"name": "Isla Gomez", "role": "On-call Engineer", "email": "isla.gomez@example.com", "team": "Orders"},
    {"name": "Jack Wilson", "role": "On-call Engineer", "email": "jack.wilson@example.com", "team": "Identity"},
    {"name": "Kira Shah", "role": "On-call Engineer", "email": "kira.shah@example.com", "team": "Search"},
    {"name": "Mason Lee", "role": "On-call Engineer", "email": "mason.lee@example.com", "team": "Data"},
    {"name": "Nora White", "role": "On-call Engineer", "email": "nora.white@example.com", "team": "Fulfillment"},
    {"name": "Owen Hall", "role": "On-call Engineer", "email": "owen.hall@example.com", "team": "Comms"},
    {"name": "Priya Das", "role": "On-call Engineer", "email": "priya.das@example.com", "team": "Risk"},
    {"name": "Quinn Stone", "role": "On-call Engineer", "email": "quinn.stone@example.com", "team": "Observability"},
]

DATABASES = [
    {"name": "users-db", "type": "postgres"},
    {"name": "orders-db", "type": "postgres"},
    {"name": "inventory-db", "type": "mysql"},
    {"name": "payments-ledger", "type": "postgres"},
    {"name": "search-index", "type": "elasticsearch"},
    {"name": "feature-store", "type": "redis"},
]

SERVICES = [
    {"name": "api-gateway", "description": "Public API entrypoint", "criticality": "high", "on_call_team": "Platform", "team": "Platform"},
    {"name": "web-bff", "description": "Web backend-for-frontend", "criticality": "high", "on_call_team": "Platform", "team": "Platform"},
    {"name": "mobile-bff", "description": "Mobile backend-for-frontend", "criticality": "high", "on_call_team": "Platform", "team": "Platform"},
    {"name": "auth-service", "description": "Authentication service", "criticality": "high", "on_call_team": "Identity", "team": "Identity"},
    {"name": "profile-service", "description": "Customer profile manager", "criticality": "medium", "on_call_team": "Identity", "team": "Identity"},
    {"name": "catalog-service", "description": "Product catalog", "criticality": "high", "on_call_team": "Search", "team": "Search"},
    {"name": "search-service", "description": "Search query API", "criticality": "high", "on_call_team": "Search", "team": "Search"},
    {"name": "recommendation-service", "description": "Product recommendations", "criticality": "medium", "on_call_team": "Data", "team": "Data"},
    {"name": "cart-service", "description": "Shopping cart", "criticality": "high", "on_call_team": "Orders", "team": "Orders"},
    {"name": "checkout-service", "description": "Checkout orchestration", "criticality": "high", "on_call_team": "Orders", "team": "Orders"},
    {"name": "order-service", "description": "Order lifecycle", "criticality": "high", "on_call_team": "Orders", "team": "Orders"},
    {"name": "payment-service", "description": "Payment capture", "criticality": "high", "on_call_team": "Payments", "team": "Payments"},
    {"name": "fraud-service", "description": "Fraud detection", "criticality": "high", "on_call_team": "Risk", "team": "Risk"},
    {"name": "invoice-service", "description": "Invoice generation", "criticality": "medium", "on_call_team": "Payments", "team": "Payments"},
    {"name": "shipment-service", "description": "Shipment booking", "criticality": "high", "on_call_team": "Fulfillment", "team": "Fulfillment"},
    {"name": "inventory-service", "description": "Inventory availability", "criticality": "high", "on_call_team": "Fulfillment", "team": "Fulfillment"},
    {"name": "warehouse-router", "description": "Warehouse selection", "criticality": "medium", "on_call_team": "Fulfillment", "team": "Fulfillment"},
    {"name": "returns-service", "description": "Returns processing", "criticality": "medium", "on_call_team": "Fulfillment", "team": "Fulfillment"},
    {"name": "notification-service", "description": "Event notifications", "criticality": "medium", "on_call_team": "Comms", "team": "Comms"},
    {"name": "email-service", "description": "Email sender", "criticality": "low", "on_call_team": "Comms", "team": "Comms"},
    {"name": "sms-service", "description": "SMS sender", "criticality": "low", "on_call_team": "Comms", "team": "Comms"},
    {"name": "analytics-ingest", "description": "Clickstream ingest", "criticality": "medium", "on_call_team": "Data", "team": "Data"},
    {"name": "analytics-warehouse", "description": "Warehouse ETL", "criticality": "medium", "on_call_team": "Data", "team": "Data"},
    {"name": "feature-flag-service", "description": "Feature flag evaluator", "criticality": "medium", "on_call_team": "Platform", "team": "Platform"},
    {"name": "pricing-service", "description": "Dynamic pricing", "criticality": "high", "on_call_team": "Risk", "team": "Risk"},
    {"name": "tax-service", "description": "Tax computation", "criticality": "medium", "on_call_team": "Payments", "team": "Payments"},
    {"name": "loyalty-service", "description": "Rewards accounting", "criticality": "medium", "on_call_team": "Orders", "team": "Orders"},
    {"name": "support-service", "description": "Support case APIs", "criticality": "low", "on_call_team": "Comms", "team": "Comms"},
    {"name": "audit-service", "description": "Compliance event log", "criticality": "medium", "on_call_team": "Observability", "team": "Observability"},
    {"name": "metrics-service", "description": "Metrics aggregator", "criticality": "high", "on_call_team": "Observability", "team": "Observability"},
    {"name": "trace-service", "description": "Distributed tracing", "criticality": "high", "on_call_team": "Observability", "team": "Observability"},
    {"name": "config-service", "description": "Runtime config", "criticality": "high", "on_call_team": "Platform", "team": "Platform"},
    {"name": "queue-service", "description": "Async message broker facade", "criticality": "high", "on_call_team": "Platform", "team": "Platform"},
    {"name": "scheduler-service", "description": "Background job scheduler", "criticality": "medium", "on_call_team": "Platform", "team": "Platform"},
    {"name": "reporting-service", "description": "Business reports", "criticality": "low", "on_call_team": "Data", "team": "Data"},
]

DEPENDENCIES = [
    ("web-bff", "api-gateway", 25, "high"),
    ("mobile-bff", "api-gateway", 30, "high"),
    ("api-gateway", "auth-service", 15, "high"),
    ("api-gateway", "catalog-service", 40, "high"),
    ("api-gateway", "search-service", 45, "medium"),
    ("api-gateway", "cart-service", 35, "high"),
    ("api-gateway", "checkout-service", 50, "high"),
    ("cart-service", "inventory-service", 30, "high"),
    ("cart-service", "pricing-service", 28, "high"),
    ("checkout-service", "order-service", 32, "high"),
    ("checkout-service", "payment-service", 55, "high"),
    ("checkout-service", "tax-service", 25, "medium"),
    ("order-service", "shipment-service", 60, "high"),
    ("order-service", "notification-service", 18, "medium"),
    ("order-service", "loyalty-service", 20, "medium"),
    ("payment-service", "fraud-service", 38, "high"),
    ("payment-service", "invoice-service", 22, "medium"),
    ("payment-service", "payments-ledger", 10, "high"),
    ("fraud-service", "feature-store", 12, "medium"),
    ("shipment-service", "warehouse-router", 24, "high"),
    ("warehouse-router", "inventory-service", 26, "high"),
    ("inventory-service", "inventory-db", 9, "high"),
    ("catalog-service", "search-index", 12, "high"),
    ("search-service", "search-index", 11, "high"),
    ("search-service", "recommendation-service", 44, "medium"),
    ("recommendation-service", "analytics-warehouse", 38, "medium"),
    ("analytics-ingest", "queue-service", 16, "medium"),
    ("analytics-warehouse", "analytics-ingest", 29, "medium"),
    ("analytics-warehouse", "feature-store", 15, "medium"),
    ("reporting-service", "analytics-warehouse", 35, "medium"),
    ("notification-service", "email-service", 8, "low"),
    ("notification-service", "sms-service", 9, "low"),
    ("support-service", "notification-service", 10, "low"),
    ("feature-flag-service", "config-service", 7, "medium"),
    ("config-service", "queue-service", 14, "medium"),
    ("queue-service", "scheduler-service", 10, "medium"),
    ("scheduler-service", "audit-service", 19, "medium"),
    ("audit-service", "metrics-service", 20, "high"),
    ("metrics-service", "trace-service", 8, "high"),
    ("trace-service", "config-service", 13, "high"),
    ("returns-service", "order-service", 21, "medium"),
    ("returns-service", "inventory-service", 24, "medium"),
    ("profile-service", "users-db", 8, "high"),
    ("auth-service", "users-db", 6, "high"),
    ("auth-service", "metrics-service", 12, "medium"),
    ("pricing-service", "feature-store", 15, "medium"),
    ("tax-service", "orders-db", 10, "medium"),
    ("order-service", "orders-db", 11, "high"),
    ("profile-service", "support-service", 30, "low"),
    ("support-service", "profile-service", 28, "low"),
]

INCIDENTS = [
    {
        "id": "INC-2401",
        "title": "Payments ledger latency spike",
        "severity": "sev-1",
        "started_at": "2026-02-10T09:11:00Z",
        "resolved_at": "2026-02-10T10:02:00Z",
        "status": "resolved",
        "caused": "payment-service",
        "impacted": ["checkout-service", "order-service", "invoice-service", "notification-service"],
    },
    {
        "id": "INC-2402",
        "title": "Search index shard failure",
        "severity": "sev-2",
        "started_at": "2026-03-18T14:40:00Z",
        "resolved_at": "2026-03-18T15:35:00Z",
        "status": "resolved",
        "caused": "search-service",
        "impacted": ["api-gateway", "web-bff", "mobile-bff", "catalog-service"],
    },
    {
        "id": "INC-2403",
        "title": "Queue backlog saturation",
        "severity": "sev-2",
        "started_at": "2026-05-03T01:14:00Z",
        "resolved_at": "2026-05-03T03:05:00Z",
        "status": "resolved",
        "caused": "queue-service",
        "impacted": ["analytics-ingest", "scheduler-service", "audit-service", "notification-service"],
    },
    {
        "id": "INC-2404",
        "title": "Inventory DB connection exhaustion",
        "severity": "sev-1",
        "started_at": "2026-06-11T07:20:00Z",
        "resolved_at": None,
        "status": "investigating",
        "caused": "inventory-service",
        "impacted": ["cart-service", "order-service", "returns-service", "warehouse-router"],
    },
]


def seed_constraints():
    for statement in CREATE_CONSTRAINTS_AND_INDEXES:
        run_query(statement, read_only=False)


def seed_teams():
    query = """
    UNWIND $teams AS team
    MERGE (t:Team {name: team.name})
    SET t.slack_channel = team.slack_channel
    """
    run_query(query, {"teams": TEAMS}, read_only=False)


def seed_people():
    query = """
    UNWIND $people AS person
    MERGE (p:Person {email: person.email})
    SET p.name = person.name, p.role = person.role
    WITH p, person
    MATCH (t:Team {name: person.team})
    MERGE (p)-[:MEMBER_OF]->(t)
    """
    run_query(query, {"people": PEOPLE}, read_only=False)


def seed_databases():
    query = """
    UNWIND $databases AS db
    MERGE (d:Database {name: db.name})
    SET d.type = db.type
    """
    run_query(query, {"databases": DATABASES}, read_only=False)


def seed_services():
    query = """
    UNWIND $services AS service
    MERGE (s:Service {name: service.name})
    SET s.description = service.description,
        s.criticality = service.criticality,
        s.on_call_team = service.on_call_team
    WITH s, service
    MATCH (t:Team {name: service.team})
    MERGE (s)-[:OWNED_BY]->(t)
    """
    run_query(query, {"services": SERVICES}, read_only=False)


def seed_on_call_links():
    query = """
    UNWIND $services AS service
    MATCH (s:Service {name: service.name})
    MATCH (p:Person)-[:MEMBER_OF]->(:Team {name: service.team})
    WITH s, p ORDER BY p.email
    WITH s, collect(p)[0] AS primary_on_call
    MERGE (primary_on_call)-[oc:ON_CALL_FOR]->(s)
    SET oc.since = date('2025-01-01')
    """
    run_query(query, {"services": SERVICES}, read_only=False)


def seed_dependencies():
    query = """
    UNWIND $dependencies AS dep
    MATCH (s:Service {name: dep.source})
    MATCH (t)
    WHERE (t:Service OR t:Database) AND t.name = dep.target
    MERGE (s)-[r:DEPENDS_ON]->(t)
    SET r.latency_ms = dep.latency_ms,
        r.criticality = dep.criticality
    """
    payload = [
        {
            "source": source,
            "target": target,
            "latency_ms": latency,
            "criticality": criticality,
        }
        for source, target, latency, criticality in DEPENDENCIES
    ]
    run_query(query, {"dependencies": payload}, read_only=False)


def seed_incidents():
    incident_query = """
    UNWIND $incidents AS incident
    MERGE (i:Incident {id: incident.id})
    SET i.title = incident.title,
        i.severity = incident.severity,
        i.started_at = incident.started_at,
        i.resolved_at = incident.resolved_at,
        i.status = incident.status
    WITH i, incident
    MATCH (cause:Service {name: incident.caused})
    MERGE (i)-[:CAUSED]->(cause)
    """
    run_query(incident_query, {"incidents": INCIDENTS}, read_only=False)

    impact_query = """
    UNWIND $incidents AS incident
    MATCH (i:Incident {id: incident.id})
    UNWIND incident.impacted AS impacted_name
    MATCH (s:Service {name: impacted_name})
    MERGE (i)-[r:IMPACTED]->(s)
    SET r.severity = incident.severity
    """
    run_query(impact_query, {"incidents": INCIDENTS}, read_only=False)


def main():
    print("Seeding graph data...")
    seed_constraints()
    seed_teams()
    seed_people()
    seed_databases()
    seed_services()
    seed_on_call_links()
    seed_dependencies()
    seed_incidents()
    print("Seed completed successfully.")
    close_driver()


if __name__ == "__main__":
    main()
