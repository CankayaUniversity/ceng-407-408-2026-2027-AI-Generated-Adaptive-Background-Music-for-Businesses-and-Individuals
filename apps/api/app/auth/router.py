from datetime import timedelta
from http import HTTPStatus
from uuid import UUID

from fastapi import APIRouter, Depends, Request, Response

from app.admin.companies import find_site_information
from app.admin.schemas import SiteInformation
from app.auth import service
from app.auth.access import SignedIn, signed_in
from app.auth.schemas import (
    ChangedPassword,
    Credentials,
    Device,
    EmailAddress,
    LinkToken,
    NewAccount,
    NewPassword,
    OpenedLink,
    SignUpOptions,
)
from app.auth.sessions import (
    end_session,
    end_session_of_device,
    find_devices,
    start_session,
)
from app.core.access import public
from app.core.database import DatabaseSession
from app.core.language import find_language
from app.core.limits import Limit
from app.users.schemas import Me
from app.users.service import make_me

SITE_VISITS = Limit(name="site", attempts=300, period=timedelta(minutes=1))
OPENED_LINKS = Limit(name="open_link", attempts=30, period=timedelta(minutes=1))
LINKS_OF_A_NETWORK = Limit(name="links_address", attempts=3, period=timedelta(hours=1))
SIGN_UPS = Limit(name="sign_up", attempts=5, period=timedelta(hours=1))
LOGINS_OF_A_NETWORK = Limit(name="login_address", attempts=10, period=timedelta(minutes=15))
RESETS = Limit(name="reset_password", attempts=10, period=timedelta(minutes=15))

router = APIRouter(prefix="/api/auth")
site_router = APIRouter(prefix="/api/site")


@site_router.get("", dependencies=[Depends(public(SITE_VISITS))])
def read_site_information(session: DatabaseSession) -> SiteInformation:
    return find_site_information(session)


@router.get("/options", dependencies=[Depends(public(SITE_VISITS))])
def read_sign_up_options(session: DatabaseSession) -> SignUpOptions:
    return SignUpOptions(sign_up_is_open=service.is_sign_up_open(session))


@router.post(
    "/sign-up-links",
    status_code=HTTPStatus.NO_CONTENT,
    dependencies=[Depends(public(LINKS_OF_A_NETWORK))],
)
def send_sign_up_link(address: EmailAddress, session: DatabaseSession, request: Request) -> None:
    service.send_link_to_sign_up(session, address.email, find_language(request))


@router.post("/sign-up-links/open", dependencies=[Depends(public(OPENED_LINKS))])
def open_sign_up_link(link: LinkToken, session: DatabaseSession) -> OpenedLink:
    return OpenedLink(email=service.find_email_of_link(session, link.token))


@router.post("/sign-up", status_code=HTTPStatus.CREATED, dependencies=[Depends(public(SIGN_UPS))])
def sign_up(
    new_account: NewAccount, session: DatabaseSession, request: Request, response: Response
) -> Me:
    user = service.create_account(session, new_account, find_language(request))

    start_session(session, user, request, response)

    return make_me(session, user)


@router.post("/login", dependencies=[Depends(public(LOGINS_OF_A_NETWORK))])
def log_in(
    credentials: Credentials, session: DatabaseSession, request: Request, response: Response
) -> Me:
    user = service.check_login(session, credentials)

    start_session(session, user, request, response)

    return make_me(session, user)


@router.post("/logout", status_code=HTTPStatus.NO_CONTENT, dependencies=[Depends(signed_in)])
def log_out(session: DatabaseSession, request: Request, response: Response) -> None:
    end_session(session, request, response)


@router.post(
    "/password-links",
    status_code=HTTPStatus.NO_CONTENT,
    dependencies=[Depends(public(LINKS_OF_A_NETWORK))],
)
def send_password_link(address: EmailAddress, session: DatabaseSession, request: Request) -> None:
    service.send_link_to_reset(session, address.email, find_language(request))


@router.post("/password", status_code=HTTPStatus.NO_CONTENT, dependencies=[Depends(public(RESETS))])
def reset_password(new_password: NewPassword, session: DatabaseSession) -> None:
    service.save_forgotten_password(session, new_password)


@router.put("/password", status_code=HTTPStatus.NO_CONTENT)
def change_password(
    user: SignedIn, passwords: ChangedPassword, session: DatabaseSession, request: Request
) -> None:
    service.save_changed_password(session, user, passwords, request)


@router.get("/devices")
def list_devices(user: SignedIn, session: DatabaseSession, request: Request) -> list[Device]:
    return find_devices(session, user, request)


@router.delete("/devices", status_code=HTTPStatus.NO_CONTENT)
def sign_out_other_devices(user: SignedIn, session: DatabaseSession, request: Request) -> None:
    service.sign_out_others(session, user, request)


@router.delete("/devices/{device_id}", status_code=HTTPStatus.NO_CONTENT)
def sign_out_device(user: SignedIn, device_id: UUID, session: DatabaseSession) -> None:
    end_session_of_device(session, user, device_id)
