from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text

db = SQLAlchemy()


class Feedback(db.Model):
    __tablename__ = "feedback"
    id = db.Column(db.Integer, primary_key=True)
    submission = db.Column(db.Text, nullable=False, unique=True)
    overall = db.Column(db.Integer)
    reception = db.Column(db.Integer)
    waiting = db.Column(db.Integer)
    collection = db.Column(db.Integer)
    cleanliness = db.Column(db.Integer)
    language = db.Column(db.Text, nullable=False)
    created = db.Column(
        db.Integer, nullable=False, server_default=text("(unixepoch())")
    )
    message = db.Column(db.Text, nullable=False, server_default="")
    voice = db.deferred(db.Column(db.LargeBinary))
    voice_hash = db.Column(db.Text)
    status = db.Column(db.Text, nullable=False, server_default="completed")
    updated = db.Column(
        db.Integer, nullable=False, server_default=text("(unixepoch())")
    )
    confirmed = db.Column(db.Integer, nullable=False, server_default=text("1"))
    __table_args__ = (
        db.Index("by_date", "created"),
        db.Index("pending", "updated", sqlite_where=text("status='in_progress'")),
    )


RATINGS = (
    Feedback.overall,
    Feedback.reception,
    Feedback.waiting,
    Feedback.collection,
    Feedback.cleanliness,
)
