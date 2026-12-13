"""Adopt the verified Revy SQLite schema or initialize an empty installation."""

import sqlite3
from alembic import op

revision = "0001"
down_revision = None

DDL = """CREATE TABLE feedback(
id INTEGER PRIMARY KEY, submission TEXT UNIQUE NOT NULL,
overall INTEGER, reception INTEGER, waiting INTEGER, collection INTEGER,
cleanliness INTEGER, language TEXT NOT NULL,
created INTEGER NOT NULL DEFAULT (unixepoch()),
message TEXT NOT NULL DEFAULT '', voice BLOB, voice_hash TEXT,
status TEXT NOT NULL DEFAULT 'completed',
updated INTEGER NOT NULL DEFAULT (unixepoch()), confirmed INTEGER NOT NULL DEFAULT 1)"""
INDEXES = (
    "CREATE INDEX by_date ON feedback(created)",
    "CREATE INDEX pending ON feedback(updated) WHERE status='in_progress'",
)


def signature(execute):
    columns = [tuple(row) for row in execute("PRAGMA table_info(feedback)")]
    indexes = sorted(
        tuple(row)
        for row in execute(
            "SELECT name,sql FROM sqlite_master WHERE type='index' AND tbl_name='feedback'"
        )
    )
    unique = list(execute("PRAGMA index_info(sqlite_autoindex_feedback_1)"))
    return columns, indexes, [tuple(row) for row in unique]


def upgrade():
    run = op.get_bind().exec_driver_sql
    if run(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='feedback'"
    ).first():
        expected = sqlite3.connect(":memory:")
        try:
            for sql in (DDL, *INDEXES):
                expected.execute(sql)
            if signature(run) != signature(expected.execute):
                raise RuntimeError(
                    "Unrecognized feedback schema. Review before migrating."
                )
        finally:
            expected.close()
    else:
        for sql in (DDL, *INDEXES):
            run(sql)


def downgrade():
    raise RuntimeError(
        "Keep the feedback baseline. Restore a verified backup if necessary."
    )
