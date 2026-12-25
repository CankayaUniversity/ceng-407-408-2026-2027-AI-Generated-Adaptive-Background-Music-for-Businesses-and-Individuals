import sys

from pydantic import TypeAdapter, ValidationError
from sqlalchemy.orm import Session

from app.admin.schemas import WebAddress
from app.admin.service import find_site_choices
from app.auth.invitations import EmailHasAccount, add_invitation
from app.auth.links import write_link_address
from app.core.database import engine
from app.users.schemas import Email, Role

type Words = tuple[Email] | tuple[Email, WebAddress]

WORDS: TypeAdapter[Words] = TypeAdapter(Words)


def invite_admin(email: str, web_address: str | None = None) -> str:
    with Session(engine) as session, session.begin():
        link = add_invitation(session, email, Role.ADMIN)

        return write_link_address(web_address or find_site_choices(session).web_address, link)


def main() -> None:
    try:
        address = invite_admin(*WORDS.validate_python(sys.argv[1:]))
    except ValidationError:
        sys.exit("Use: python -m app.auth.invite_admin <email> [web address]")
    except EmailHasAccount:
        sys.exit("This email address has an account already.")

    sys.stdout.write(f"{address}\n")


if __name__ == "__main__":
    main()
