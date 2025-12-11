"""Middleware for extracting and validating run_id from request headers."""

from fastapi import Request
from fastapi.responses import JSONResponse


# Routes that don't require run-id header
EXEMPT_PATHS = [
    "/",
    "/health",
    "/docs",
    "/openapi.json",
    "/redoc",
    "/api/v1/run/init",  # Run initialization endpoint doesn't need run-id yet
]


def normalize_path(path: str) -> str:
    """Normalize path by removing trailing slashes (except root).
    
    Args:
        path: Original path string.
        
    Returns:
        Normalized path string.
    """
    if path == "/":
        return path
    return path.rstrip("/")


async def run_id_middleware(request: Request, call_next):
    """Extract run_id from X-Run-ID header and attach to request state.
    
    Allows certain paths (health check, docs, CORS preflight) to bypass run-id requirement.
    For other paths, requires X-Run-ID header and attaches it to request state.
    
    Args:
        request: FastAPI request object.
        call_next: Next middleware/route handler in the chain.
        
    Returns:
        Response from the next handler.
        
    Raises:
        HTTPException: 400 error if X-Run-ID header is missing for non-exempt paths.
    """
    # Allow CORS preflight (OPTIONS) requests to bypass run-id requirement
    if request.method == "OPTIONS":
        response = await call_next(request)
        return response
    
    # Normalize path and check if it's exempt
    normalized_path = normalize_path(request.url.path)
    if normalized_path in EXEMPT_PATHS:
        response = await call_next(request)
        return response
    
    run_id = request.headers.get("x-run-id")
    if not run_id:
        # Return proper JSONResponse with CORS headers
        origin = request.headers.get("origin")
        response = JSONResponse(
            status_code=400,
            content={"detail": "Missing x-run-id header"}
        )
        # Add CORS headers manually
        if origin:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
        else:
            response.headers["Access-Control-Allow-Origin"] = "*"
        response.headers["Access-Control-Allow-Methods"] = "*"
        response.headers["Access-Control-Allow-Headers"] = "*"
        response.headers["Access-Control-Expose-Headers"] = "*"
        return response
    
    request.state.run_id = run_id
    response = await call_next(request)
    return response

