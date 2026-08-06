from fastapi import APIRouter, HTTPException, Query

from app.db.neo4j_client import DBConfigError, DBUnavailableError
from app.models.schemas import APIResponse
from app.services import graph_service

router = APIRouter(prefix="/api", tags=["graph"])


def handle_service_call(func, *args):
    try:
        return APIResponse(success=True, data=func(*args))
    except DBConfigError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except DBUnavailableError as exc:
        raise HTTPException(
            status_code=503,
            detail="Database unavailable. Please try again shortly.",
        ) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/services", response_model=APIResponse)
def get_services():
    return handle_service_call(graph_service.list_services)


@router.get("/blast-radius", response_model=APIResponse)
def get_blast_radius(service: str = Query(min_length=2, max_length=120)):
    return handle_service_call(graph_service.blast_radius, service)


@router.get("/page-list", response_model=APIResponse)
def get_page_list(service: str = Query(min_length=2, max_length=120)):
    return handle_service_call(graph_service.page_list, service)


@router.get("/spof", response_model=APIResponse)
def get_spof():
    return handle_service_call(graph_service.single_points_of_failure)


@router.get("/incidents/overlap", response_model=APIResponse)
def get_incident_overlap(service: str = Query(min_length=2, max_length=120)):
    return handle_service_call(graph_service.incident_overlap, service)


@router.get("/path", response_model=APIResponse)
def get_path(
    source: str = Query(min_length=2, max_length=120),
    target: str = Query(min_length=2, max_length=120),
):
    if source == target:
        raise HTTPException(status_code=400, detail="source and target must be different")
    return handle_service_call(graph_service.shortest_path, source, target)
