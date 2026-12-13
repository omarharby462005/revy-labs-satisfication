import io
from flask import (
    Blueprint,
    abort,
    redirect,
    render_template,
    request,
    session,
    send_file,
)
from services.evaluations import expire, recording
from services.analytics import report
from services.voice import playback_type

bp = Blueprint("dashboard", __name__)


@bp.get("/dashboard")
def dashboard():
    if not session.get("staff"):
        return redirect("/login")
    return render_template("dashboard.html")


@bp.get("/api/dashboard")
def analytics():
    if not session.get("staff"):
        abort(401)
    expire()
    return report(request.args)


@bp.get("/api/voice/<int:feedback_id>")
def voice(feedback_id):
    if not session.get("staff"):
        abort(401)
    audio = recording(feedback_id)
    if not audio:
        abort(404)
    return send_file(io.BytesIO(audio), mimetype=playback_type(audio), conditional=True)
