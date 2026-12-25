import base64
from datetime import timedelta
from hashlib import sha256
from typing import Any

from fastapi import APIRouter, Depends, Request
from fastapi.responses import HTMLResponse

from app.core.access import public
from app.core.limits import Limit
from app.document.page import STYLE, make_page
from app.document.schema import make_schema

VISITS = Limit(name="document", attempts=60, period=timedelta(minutes=1))
STYLE_HASH = base64.b64encode(sha256(STYLE.encode()).digest()).decode()
CONTENT_RULES = f"default-src 'none'; style-src 'sha256-{STYLE_HASH}'; frame-ancestors 'none'"

router = APIRouter(
    prefix="/api/docs", include_in_schema=False, dependencies=[Depends(public(VISITS))]
)


@router.get("")
def read_document(request: Request) -> HTMLResponse:
    page = make_page(make_schema(request.app))

    return HTMLResponse(page, headers={"Content-Security-Policy": CONTENT_RULES})


@router.get("/schema.json")
def read_document_schema(request: Request) -> dict[str, Any]:
    return make_schema(request.app)
