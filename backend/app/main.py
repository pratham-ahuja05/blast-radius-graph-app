from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.db.neo4j_client import DBUnavailableError, close_driver, run_query
from app.models.schemas import APIResponse
from app.routes.api import router as api_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    close_driver()


app = FastAPI(title="BlastRadius API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content=APIResponse(success=False, error=str(exc.detail)).model_dump(),
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content=APIResponse(success=False, error=str(exc)).model_dump(),
    )


@app.exception_handler(Exception)
async def unexpected_exception_handler(_, __):
    return JSONResponse(
        status_code=500,
        content=APIResponse(success=False, error="Internal server error").model_dump(),
    )


@app.get("/health")
def health():
    return APIResponse(success=True, data={"status": "ok"})


@app.get("/health/db")
def health_db():
    try:
        run_query("RETURN 1 AS healthy")
    except DBUnavailableError as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
    return APIResponse(success=True, data={"status": "ok", "database": "reachable"})


app.include_router(api_router)
