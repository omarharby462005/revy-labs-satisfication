import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import URL

ROOT = Path(__file__).resolve().parent


def settings():
    load_dotenv(ROOT / ".env", interpolate=False)
    env = os.environ
    if not env.get("SECRET_KEY") or not env.get("STAFF_HASH"):
        raise RuntimeError("Missing staff hash or secret")
    name = env.get("LAB_NAME", "Daman Labs")
    path = Path(env.get("DATABASE", ROOT / "instance" / "lab.db")).resolve()
    path.parent.mkdir(parents=True, exist_ok=True)
    return dict(
        SECRET_KEY=env["SECRET_KEY"],
        STAFF_HASH=env["STAFF_HASH"],
        STAFF_USER=env.get("STAFF_USER", "admin"),
        SESSION_COOKIE_SAMESITE="Strict",
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SECURE=env.get("APP_ENV", "local") == "production",
        PERMANENT_SESSION_LIFETIME=28800,
        MAX_CONTENT_LENGTH=16384,
        DEBUG=False,
        PORT=int(env.get("PORT", 8080)),
        SQLALCHEMY_DATABASE_URI=URL.create("sqlite", database=str(path)),
        SQLALCHEMY_ENGINE_OPTIONS={"connect_args": {"timeout": 5}, "hide_parameters": True},
        BRAND=dict(
            name=name,
            logo=env.get("LOGO", "/static/images/daman.png"),
            name_ar=env.get("LAB_NAME_AR")
            or ("معامل ضمان" if name == "Daman Labs" else name),
        ),
        KIOSK=dict(
            language=env.get("LANGUAGE", "ar"),
            idle=int(env.get("IDLE_SECONDS", 60)),
            thanks=int(env.get("THANK_SECONDS", 15)),
        ),
    )
