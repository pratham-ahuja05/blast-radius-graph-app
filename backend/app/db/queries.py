SERVICE_LIST_QUERY = """
MATCH (s:Service)
RETURN s.name AS name, s.description AS description, s.criticality AS criticality, s.on_call_team AS on_call_team
ORDER BY s.name
"""

BLAST_RADIUS_QUERY = """
MATCH (source:Service {name: $service_name})
MATCH p = (source)-[:DEPENDS_ON*1..10]->(affected:Service)
WHERE affected <> source
  AND ALL(n IN nodes(p) WHERE single(m IN nodes(p) WHERE m = n))
WITH affected, min(length(p)) AS hop_distance
RETURN hop_distance,
       collect(DISTINCT affected {
         .name,
         .description,
         .criticality,
         .on_call_team
       }) AS services
ORDER BY hop_distance
"""

PAGE_LIST_QUERY = """
MATCH (source:Service {name: $service_name})
OPTIONAL MATCH p = (source)-[:DEPENDS_ON*1..10]->(affected:Service)
WHERE affected <> source
  AND ALL(n IN nodes(p) WHERE single(m IN nodes(p) WHERE m = n))
WITH collect(DISTINCT affected) + source AS impacted_nodes
UNWIND impacted_nodes AS impacted_service
OPTIONAL MATCH (impacted_service)-[:OWNED_BY]->(team:Team)
OPTIONAL MATCH (person:Person)-[oc:ON_CALL_FOR]->(impacted_service)
OPTIONAL MATCH (person)-[:MEMBER_OF]->(member_team:Team)
RETURN DISTINCT impacted_service.name AS service,
       team.name AS team,
       team.slack_channel AS slack_channel,
       person.name AS person,
       person.email AS email,
       person.role AS role,
       oc.since AS on_call_since,
       member_team.name AS member_of
ORDER BY service, team, person
"""

SPOF_QUERY = """
MATCH (dependent:Service)-[:DEPENDS_ON]->(target:Service)
WITH target, collect(DISTINCT dependent) AS dependents
UNWIND dependents AS dependent
OPTIONAL MATCH path_to_alt=(dependent)-[:DEPENDS_ON*1..6]->(alt:Service)
WHERE alt <> target
  AND EXISTS((alt)-[:DEPENDS_ON*1..6]->(target))
WITH target, dependents, dependent, count(path_to_alt) AS alt_path_count
WITH target,
     size(dependents) AS dependent_count,
     sum(CASE WHEN alt_path_count = 0 THEN 1 ELSE 0 END) AS no_alternative_count
WHERE dependent_count > 0
WITH target,
     dependent_count,
     no_alternative_count,
     round((toFloat(no_alternative_count) / dependent_count) * 100.0) / 100.0 AS fragility_score
RETURN target.name AS service,
       dependent_count,
       no_alternative_count,
       fragility_score,
       CASE
         WHEN fragility_score >= 0.8 AND dependent_count >= 3 THEN 'critical'
         WHEN fragility_score >= 0.5 THEN 'high'
         WHEN fragility_score >= 0.3 THEN 'medium'
         ELSE 'low'
       END AS risk_level
ORDER BY fragility_score DESC, dependent_count DESC, service ASC
LIMIT 25
"""

INCIDENT_OVERLAP_QUERY = """
MATCH (source:Service {name: $service_name})
OPTIONAL MATCH p=(source)-[:DEPENDS_ON*1..10]->(affected:Service)
WHERE affected <> source
  AND ALL(n IN nodes(p) WHERE single(m IN nodes(p) WHERE m = n))
WITH source, collect(DISTINCT affected.name) + source.name AS blast_services
MATCH (incident:Incident)-[:IMPACTED]->(impacted:Service)
WITH incident, collect(DISTINCT impacted.name) AS impacted_services, blast_services
WITH incident,
     impacted_services,
     blast_services,
     [name IN blast_services WHERE name IN impacted_services] AS overlap
RETURN incident.id AS incident_id,
       incident.title AS title,
       incident.severity AS severity,
       incident.status AS status,
       incident.started_at AS started_at,
       incident.resolved_at AS resolved_at,
       size(overlap) AS overlap_count,
       overlap,
       impacted_services
ORDER BY overlap_count DESC, started_at DESC
"""

SHORTEST_PATH_QUERY = """
MATCH (source:Service {name: $source}), (target:Service {name: $target})
OPTIONAL MATCH p = shortestPath((source)-[:DEPENDS_ON*..15]->(target))
RETURN CASE WHEN p IS NULL THEN [] ELSE [node IN nodes(p) | node.name] END AS path,
       CASE WHEN p IS NULL THEN null ELSE length(p) END AS hops
"""

CREATE_CONSTRAINTS_AND_INDEXES = [
    "CREATE CONSTRAINT service_name_unique IF NOT EXISTS FOR (s:Service) REQUIRE s.name IS UNIQUE",
    "CREATE CONSTRAINT team_name_unique IF NOT EXISTS FOR (t:Team) REQUIRE t.name IS UNIQUE",
    "CREATE CONSTRAINT person_email_unique IF NOT EXISTS FOR (p:Person) REQUIRE p.email IS UNIQUE",
    "CREATE CONSTRAINT incident_id_unique IF NOT EXISTS FOR (i:Incident) REQUIRE i.id IS UNIQUE",
    "CREATE CONSTRAINT database_name_unique IF NOT EXISTS FOR (d:Database) REQUIRE d.name IS UNIQUE",
    "CREATE INDEX service_criticality_idx IF NOT EXISTS FOR (s:Service) ON (s.criticality)",
    "CREATE INDEX incident_status_idx IF NOT EXISTS FOR (i:Incident) ON (i.status)",
]
