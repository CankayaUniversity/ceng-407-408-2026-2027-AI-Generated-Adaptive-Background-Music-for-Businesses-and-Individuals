from ipaddress import ip_address

from pydantic import HttpUrl
from sqlalchemy.orm import Session

from app.admin.mail import find_mail_account
from app.admin.schemas import (
    ClaudeSettings,
    Company,
    CompanyPurpose,
    MusicSettings,
    OpenAiFormatSettings,
    ProviderSettings,
    SiteInformation,
    is_in_private_network,
)
from app.admin.service import find_providers, find_site_choices
from app.clients.language_model import claude
from app.clients.music import elevenlabs

LABELS_OF_A_DOMAIN = 2
LETTERS_OF_A_COUNTRY = 2
SHARED_ENDINGS = {"ac", "co", "com", "edu", "gov", "net", "org"}


def is_number(host: str) -> bool:
    try:
        ip_address(host)
    except ValueError:
        return False

    return True


def name_company(host: str) -> str:
    if is_number(host):
        return host

    labels = host.split(".")
    ends_in_a_country = len(labels[-1]) == LETTERS_OF_A_COUNTRY and labels[-2] in SHARED_ENDINGS
    fewest_labels = LABELS_OF_A_DOMAIN + ends_in_a_country

    return ".".join(labels[1:] if len(labels) > fewest_labels else labels)


def find_host(settings: ProviderSettings) -> str:
    match settings:
        case OpenAiFormatSettings():
            return settings.address.host or ""
        case ClaudeSettings():
            return HttpUrl(claude.ADDRESS).host or ""
        case MusicSettings():
            return HttpUrl(elevenlabs.ADDRESS).host or ""


def find_companies(session: Session) -> list[Company]:
    hosts = {
        CompanyPurpose(saved.settings.kind): find_host(saved.settings)
        for saved in find_providers(session)
    }

    mail = find_mail_account(session)

    if mail is not None:
        hosts[CompanyPurpose.MAIL] = mail.account.server

    return [
        Company(purpose=purpose, name=name_company(hosts[purpose]))
        for purpose in CompanyPurpose
        if purpose in hosts and not is_in_private_network(hosts[purpose])
    ]


def find_photo_company(session: Session) -> str | None:
    companies = {company.purpose: company.name for company in find_companies(session)}

    return companies.get(CompanyPurpose.PHOTO)


def find_site_information(session: Session) -> SiteInformation:
    choices = find_site_choices(session)

    return SiteInformation(
        operator=choices.operator,
        contact_email=choices.contact_email,
        companies=find_companies(session),
    )
