from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from flask import abort
from sqlalchemy import select, func, or_, text
from models import Feedback as F, RATINGS, db

CAIRO = ZoneInfo("Africa/Cairo")
DAY = timedelta(days=1)


def local(ts):
    return datetime.fromtimestamp(ts, CAIRO)


def midnight(day):
    return int(datetime.combine(day, datetime.min.time(), CAIRO).timestamp())


def filters(args, today):
    ranges = {
        "today": (today, today),
        "yesterday": (today - DAY, today - DAY),
        "7": (today - 6 * DAY, today),
        "30": (today - 29 * DAY, today),
    }
    period = args.get("period", "all")
    conditions = []
    try:
        page = int(args.get("page", 1))
        if period != "all":
            if period == "custom":
                start, end = (date.fromisoformat(args[k]) for k in ("start", "end"))
            else:
                start, end = ranges[period]
            if start > end:
                abort(400)
            conditions.extend(
                [F.created >= midnight(start), F.created < midnight(end + DAY)]
            )
    except (KeyError, ValueError, OverflowError, OSError):
        abort(400)
    if args.get("low") == "1":
        conditions.append(or_(*(field <= 2 for field in RATINGS)))
    if args.get("status"):
        if args["status"] not in ("completed", "incomplete", "in_progress"):
            abort(400)
        conditions.append(F.status == args["status"])
    extras = {"written": F.message != "", "voice": F.voice.is_not(None)}
    extras["any"] = or_(*extras.values())
    if args.get("extra"):
        if args["extra"] not in extras:
            abort(400)
        conditions.append(extras[args["extra"]])
    return conditions, page


def report(args):
    today = datetime.now(CAIRO).date()
    conditions, page = filters(args, today)

    def query(*columns):
        return select(*columns).select_from(F).where(*conditions)

    def counts(column):
        return dict(
            db.session.execute(query(column, func.count()).group_by(column)).all()
        )

    # Keep totals, aggregates and the page on one SQLite read snapshot.
    db.session.execute(text("BEGIN"))
    total, *scores = db.session.execute(
        query(func.count(), *(func.avg(c) for c in RATINGS))
    ).one()
    distribution = counts(F.overall)
    statuses = counts(F.status)
    day = func.cairo_day(F.created)
    trend = dict(
        db.session.execute(
            query(day, func.count()).group_by(day).order_by(day.desc()).limit(14)
        ).all()
    )
    pages = max(1, (total + 11) // 12)
    page = max(1, min(page, pages))
    rows = []
    records = query(
        F.id,
        F.created,
        *RATINGS,
        F.status,
        F.language,
        F.message,
        F.voice.is_not(None).label("audio")
    )
    for row in db.session.execute(
        records.order_by(F.id.desc()).limit(12).offset((page - 1) * 12)
    ):
        stamp = local(row.created)
        rows.append(
            dict(
                id=row.id,
                date=stamp.date().isoformat(),
                time=stamp.strftime("%H:%M:%S"),
                ratings=[getattr(row, c.key) for c in RATINGS],
                status=row.status,
                language=row.language,
                message=row.message,
                audio=row.audio,
            )
        )
    return dict(
        total=total,
        counts=statuses,
        scores=scores,
        today=trend.get(today.isoformat(), 0),
        distribution=[distribution.get(i, 0) for i in range(1, 6)],
        trend=list(reversed(trend.items())),
        rows=rows,
        page=page,
        pages=pages,
    )
