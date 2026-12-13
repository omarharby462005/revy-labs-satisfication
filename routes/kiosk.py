import json
import hashlib
from uuid import UUID
from flask import Blueprint, abort, current_app, jsonify, render_template, request
from services.evaluations import expire, persist
from services.voice import normalize
from .limits import limit

bp = Blueprint("kiosk", __name__)


@bp.get("/")
def kiosk():
    return render_template("kiosk.html", settings=current_app.config["KIOSK"])


@bp.get("/health")
def health():
    expire()
    return {"ok": True}


@bp.post("/api/progress")
@bp.post("/api/feedback")
def submit():
    progress = request.path == "/api/progress"
    if progress:
        limit("progress", 240)
        if not request.is_json:
            abort(400)
    else:
        limit("submit", 40)
    upload = None
    if request.mimetype == "multipart/form-data":
        if request.headers.get("X-Kiosk") != "1":
            abort(403)
        request.max_content_length = 2_030_000
        request.max_form_parts = 2
        try:
            data = json.loads(request.form["data"])
        except (ValueError, RecursionError):
            abort(400)
        upload = request.files["voice"]
    else:
        data = request.get_json()
    optional = "ended" if progress else "message"
    if not isinstance(data, dict) or set(data) - {optional} != {
        "submission",
        "language",
        "ratings",
    }:
        abort(400)
    ended = data.get("ended", False)
    if type(ended) is not bool:
        abort(400)
    message = data.get("message", "")
    if upload is not None and message:
        abort(400)
    if not isinstance(message, str) or len(message) > 1000 or "\x00" in message:
        abort(400)
    try:
        message.encode()
    except UnicodeError:
        abort(400)
    ratings = data["ratings"]
    if (
        type(ratings) is not list
        or not 1 <= len(ratings) <= 5
        or (not progress and len(ratings) != 5)
        or any(type(n) is not int or not 1 <= n <= 5 for n in ratings)
        or data["language"] not in ("ar", "en")
    ):
        abort(400)
    try:
        key = str(UUID(str(data["submission"])))
    except ValueError:
        abort(400)
    audio = digest = None
    if upload is not None:
        raw = upload.read()
        digest = hashlib.sha256(raw).hexdigest()
        audio = normalize(raw, upload.mimetype)
    result = persist(
        key,
        data["language"],
        ratings,
        ended,
        not progress,
        message.strip(),
        digest,
        audio,
    )
    return jsonify(id=result)
