"""Emergent preview only: thin reverse proxy  /api/*  ->  Laravel (php artisan serve on 127.0.0.1:8002).

The real backend is the Laravel app in /app/marketplace (PHP 8.3, PostgreSQL). Supervisor in the Emergent container
always starts uvicorn on :8001 and the ingress sends /api/* here, so this file forwards every request unchanged:
method, path, query, body, all headers (incl. Cookie / X-XSRF-TOKEN) and every Set-Cookie back. Not deployed to Render.
"""
import os
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

UPSTREAM = os.environ.get("LARAVEL_UPSTREAM", "http://127.0.0.1:8002")
HOP = {"connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailers", "transfer-encoding", "upgrade", "content-length", "content-encoding"}

app = FastAPI(title="NemX preview proxy")
client = httpx.AsyncClient(base_url=UPSTREAM, timeout=httpx.Timeout(30.0, connect=3.0), follow_redirects=False)


@app.api_route("/api/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"])
async def proxy(path: str, request: Request):
    headers = {k: v for k, v in request.headers.items() if k.lower() not in HOP and k.lower() != "host"}
    host = request.headers.get("host", "")
    headers["host"] = host
    headers["x-forwarded-host"] = host
    headers["x-forwarded-proto"] = request.headers.get("x-forwarded-proto", "https")
    headers["x-forwarded-for"] = request.headers.get("x-forwarded-for", request.client.host if request.client else "")
    try:
        upstream = await client.request(request.method, f"/api/{path}", params=request.query_params.multi_items(), content=await request.body(), headers=headers)
    except httpx.RequestError:
        return JSONResponse(status_code=503, content={"error": {"code": "BACKEND_DOWN", "message": "Laravel is not running. Run scripts/dev-up.sh", "fields": {}}, "meta": {}})
    resp = Response(content=upstream.content, status_code=upstream.status_code)
    for k, v in upstream.headers.multi_items():
        if k.lower() not in HOP:
            resp.headers.append(k, v)
    return resp


# No CORS middleware here on purpose: the proxy passes Laravel's own CORS answer through (config/cors.php),
# so preview and production behave the same.


@app.on_event("shutdown")
async def shutdown():
    await client.aclose()
