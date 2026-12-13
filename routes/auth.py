import secrets
from flask import (
    Blueprint,
    abort,
    current_app,
    redirect,
    render_template,
    request,
    session,
)
from werkzeug.security import check_password_hash
from .limits import limit

bp = Blueprint("auth", __name__)


def csrf():
    if not session.get("csrf") or request.form.get("csrf") != session["csrf"]:
        abort(403)


@bp.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        csrf()
        limit("login", 10)
        if (
            check_password_hash(
                current_app.config["STAFF_HASH"], request.form.get("password", "")
            )
            and request.form.get("username") == current_app.config["STAFF_USER"]
        ):
            session.clear()
            session.permanent = True
            session.update(staff=True, csrf=secrets.token_hex())
            return redirect("/dashboard")
    session.setdefault("csrf", secrets.token_hex())
    return render_template("login.html", error=request.method == "POST")


@bp.post("/logout")
def logout():
    csrf()
    session.clear()
    return redirect("/login")
