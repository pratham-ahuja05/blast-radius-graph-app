import os
import time
from functools import lru_cache
from typing import Any

from dotenv import load_dotenv
from neo4j import GraphDatabase, TRUST_ALL_CERTIFICATES
from neo4j.exceptions import AuthError, Neo4jError, ServiceUnavailable, SessionExpired

load_dotenv()

RETRYABLE_EXCEPTIONS = (ServiceUnavailable, SessionExpired)


class DBUnavailableError(RuntimeError):
    """Raised when the database cannot be reached after retries."""


class DBConfigError(RuntimeError):
    """Raised when database configuration is missing."""


@lru_cache(maxsize=1)
def get_driver():
    uri = os.getenv("COGNODB_URI")
    user = os.getenv("COGNODB_USER")
    password = os.getenv("COGNODB_PASSWORD")

    if not uri or not user or not password:
        raise DBConfigError(
            "Missing CognoDB credentials. Set COGNODB_URI, COGNODB_USER, and COGNODB_PASSWORD."
        )

    # Workaround: the CognoDB server's TLS certificate is expired, so it fails
    # certificate verification. Convert the encrypted scheme to `neo4j` and trust
    # all certificates so the app can connect. REVERT this once the cert is renewed.
    if uri.startswith("bolt+s://"):
        uri = "neo4j://" + uri.split("://")[1]

    return GraphDatabase.driver(
        uri,
        auth=(user, password),
        encrypted=True,
        trust=TRUST_ALL_CERTIFICATES,
    )


def close_driver() -> None:
    if not get_driver.cache_info().currsize:
        return

    driver = get_driver()
    driver.close()
    get_driver.cache_clear()


def run_query(
    query: str,
    params: dict[str, Any] | None = None,
    *,
    read_only: bool = True,
    retries: int = 3,
    backoff_seconds: float = 0.5,
) -> list[dict[str, Any]]:
    params = params or {}
    last_error: Exception | None = None

    for attempt in range(retries):
        try:
            driver = get_driver()
            with driver.session() as session:
                result = session.run(query, params)
                records = [record.data() for record in result]
                if not read_only:
                    result.consume()
                return records
        except DBConfigError:
            raise
        except AuthError as exc:
            raise DBUnavailableError("Authentication with CognoDB failed.") from exc
        except RETRYABLE_EXCEPTIONS as exc:
            last_error = exc
            if attempt < retries - 1:
                time.sleep(backoff_seconds * (2**attempt))
                continue
            raise DBUnavailableError("CognoDB is currently unreachable.") from exc
        except Neo4jError as exc:
            raise RuntimeError(f"Cypher execution error: {exc.message}") from exc

    raise DBUnavailableError("CognoDB is currently unreachable.") from last_error
