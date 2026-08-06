from typing import Any

from app.db.neo4j_client import run_query
from app.db.queries import (
    BLAST_RADIUS_QUERY,
    INCIDENT_OVERLAP_QUERY,
    PAGE_LIST_QUERY,
    SERVICE_LIST_QUERY,
    SHORTEST_PATH_QUERY,
    SPOF_QUERY,
)


def list_services() -> list[dict[str, Any]]:
    return run_query(SERVICE_LIST_QUERY)


def blast_radius(service_name: str) -> list[dict[str, Any]]:
    return run_query(BLAST_RADIUS_QUERY, {"service_name": service_name})


def page_list(service_name: str) -> list[dict[str, Any]]:
    return run_query(PAGE_LIST_QUERY, {"service_name": service_name})


def single_points_of_failure() -> list[dict[str, Any]]:
    return run_query(SPOF_QUERY)


def incident_overlap(service_name: str) -> list[dict[str, Any]]:
    return run_query(INCIDENT_OVERLAP_QUERY, {"service_name": service_name})


def shortest_path(source: str, target: str) -> list[dict[str, Any]]:
    return run_query(SHORTEST_PATH_QUERY, {"source": source, "target": target})
