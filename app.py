from alembic import command
from alembic.config import Config
from flask import Flask
from sqlalchemy import event
from config import ROOT, settings
from models import db
from routes import blueprints
from services.analytics import local
from services.evaluations import expire


def configure_sqlite(connection, _):
    connection.execute("PRAGMA busy_timeout=5000")
    connection.create_function("cairo_day", 1, lambda ts: local(ts).date().isoformat())


def migrate():
    cfg = Config()
    cfg.set_main_option("script_location", str(ROOT / "migrations"))
    with db.engine.connect() as conn:
        conn.exec_driver_sql("PRAGMA journal_mode=WAL")
        conn.commit()
        with conn.begin():
            conn.exec_driver_sql("BEGIN IMMEDIATE")
            cfg.attributes["connection"] = conn
            command.upgrade(cfg, "head")


def create_app():
    app = Flask(__name__)
    app.config.update(settings())
    db.init_app(app)
    with app.app_context():
        event.listen(db.engine, "connect", configure_sqlite)
        migrate()
        expire()
    for blueprint in blueprints:
        app.register_blueprint(blueprint)
    app.context_processor(lambda: app.config["BRAND"])
    app.after_request(headers)
    return app


def headers(response):
    response.headers.update(
        {
            "Cache-Control": "no-store",
            "X-Frame-Options": "DENY",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'self'; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'",
        }
    )
    return response


app = create_app()
