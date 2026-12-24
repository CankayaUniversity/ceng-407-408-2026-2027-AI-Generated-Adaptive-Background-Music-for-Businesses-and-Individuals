<%
    def without_comments(body):
        lines = [line for line in body.splitlines() if not line.strip().startswith("# ###")]

        return "\n".join(lines).strip()
%>\
import sqlalchemy as sa
from alembic import op
${imports if imports else ""}

revision: str = ${repr(up_revision)}
down_revision: str | None = ${repr(down_revision)}
branch_labels: tuple[str, ...] | None = ${repr(branch_labels)}
depends_on: str | None = ${repr(depends_on)}


def upgrade() -> None:
    ${without_comments(upgrades) if upgrades else "pass"}


def downgrade() -> None:
    ${without_comments(downgrades) if downgrades else "pass"}
