from dataclasses import dataclass
from ipaddress import IPv4Address, IPv6Network, ip_address
from typing import override

from fastapi import Request

from app.core.errors import WrongInput
from app.core.limits import Limit, count_attempt


class AccessRule:
    def describe(self) -> str:
        return type(self).__name__


class MissingClientError(RuntimeError):
    pass


def find_network(host: str) -> str:
    try:
        address = ip_address(host)
    except ValueError as error:
        raise WrongInput from error

    if isinstance(address, IPv4Address):
        return str(address)

    if address.ipv4_mapped is not None:
        return str(address.ipv4_mapped)

    return str(IPv6Network((int(address), 64), strict=False))


def count_visit(limit: Limit, request: Request) -> None:
    if request.client is None:
        raise MissingClientError

    count_attempt(limit, find_network(request.client.host))


@dataclass(frozen=True)
class PublicAccess(AccessRule):
    limit: Limit

    def __call__(self, request: Request) -> None:
        count_visit(self.limit, request)

    @override
    def describe(self) -> str:
        return f"Everyone, {self.limit.describe()}"


def public(limit: Limit) -> PublicAccess:
    return PublicAccess(limit)
