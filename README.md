# Daman Labs

Keep the Compose project name and the existing `feedback` volume. Run `docker compose up -d --build --wait` and check `docker compose ps`. Open http://localhost:8080/ or /dashboard. The local demo uses admin / 12345. The microphone needs browser permission and localhost or HTTPS.

For a new installation, copy .env.example to .env. Supply a random SECRET_KEY and a single-quoted Werkzeug STAFF_HASH. Generate them locally with Docker Compose after copying the example and building the image.

```
docker compose build
docker compose run --rm kiosk python -c "import secrets; print(secrets.token_hex(32))"
docker compose run --rm kiosk python -c "import getpass,werkzeug.security as w; print(w.generate_password_hash(getpass.getpass()))"
```

Keep .env private. Before public deployment change the demo user and password, rotate SECRET_KEY, enable HTTPS at a trusted proxy, set APP_ENV=production for secure cookies, and recreate the container. Keep the loopback binding. One Gunicorn worker shares in-process rate limits across four threads.

## Data

SQLite stores private recordings in /data/lab.db. New recordings use mono Ogg Opus at 16 kbps. Existing WAV recordings remain playable. Never use `docker compose down -v` on this installation. Back up before upgrades. Alembic runs at startup. Revision 0001 checks the existing schema or creates an empty installation. Review schema mismatches before proceeding.

For a consistent backup, use a fresh filename in a protected location outside the project. These commands assume the default DATABASE path.

```
docker compose exec kiosk python -c "import sqlite3; s=sqlite3.connect('/data/lab.db'); b=sqlite3.connect('/tmp/snapshot.db'); s.backup(b); print(b.execute('pragma integrity_check').fetchone())"
docker compose cp kiosk:/tmp/snapshot.db ../snapshot.db
```

Verify the result is ok and secure the copy. For restore, verify the backup separately and take a fresh backup first. Stop the service, retain the current volume, and restore into a new empty volume mounted at /data with UID 10001 write access. Use SQLite backup to copy the verified source into lab.db. Start the service and verify health, counts and playback before retiring the previous volume.
