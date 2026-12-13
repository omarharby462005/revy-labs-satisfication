from flask import abort, current_app
from sqlalchemy import select, text, update, func
from models import Feedback, RATINGS, db


def expire():
    cutoff = func.unixepoch() - current_app.config["KIOSK"]["idle"]
    with db.session.begin():
        db.session.execute(
            update(Feedback)
            .where(Feedback.status == "in_progress", Feedback.updated <= cutoff)
            .values(status="incomplete")
        )


def persist(key, language, ratings, ended, confirmed, message, digest, audio):
    # Acquire SQLite's write reservation before comparing concurrent snapshots.
    with db.session.begin():
        db.session.execute(text("BEGIN IMMEDIATE"))
        row = db.session.scalar(select(Feedback).where(Feedback.submission == key))
        if row:
            saved = [
                getattr(row, c.key) for c in RATINGS if getattr(row, c.key) is not None
            ]
            common = min(len(saved), len(ratings))
            if saved[:common] != ratings[:common] or row.language != language:
                abort(409)
            if row.confirmed:
                if confirmed and (message, digest) != (row.message, row.voice_hash):
                    abort(409)
                return row.id
            if len(saved) >= len(ratings) and not confirmed:
                if ended and row.status == "in_progress":
                    row.status = "incomplete"
                return row.id
            ended = ended or row.status == "incomplete"
        else:
            row = Feedback(submission=key, language=language)
            db.session.add(row)
        for column, value in zip(RATINGS, ratings):
            setattr(row, column.key, value)
        row.status = (
            "completed"
            if len(ratings) == 5
            else ("incomplete" if ended else "in_progress")
        )
        row.confirmed = int(confirmed)
        row.message = message
        row.voice_hash = digest
        row.voice = audio
        row.updated = func.unixepoch()
        db.session.flush()
        return row.id


def recording(feedback_id):
    return db.session.scalar(select(Feedback.voice).where(Feedback.id == feedback_id))
