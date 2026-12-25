from sqlalchemy.orm import Session

from app.auth.links import add_link, make_link_token
from app.auth.models import LinkKind
from app.core.database import engine
from app.users.schemas import Role

EMAIL = "someone@example.com"
NEW_WORDS = "another long example"


def add_token(kind: LinkKind, email: str = EMAIL, role: Role | None = None) -> str:
    with Session(engine) as session, session.begin():
        return make_link_token(add_link(session, kind, email, role))
