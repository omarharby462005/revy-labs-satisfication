FROM python:3.13-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PYTHONTZPATH="" DATABASE=/data/lab.db
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && mkdir /data && chown 10001:10001 /data
COPY app.py config.py ./
COPY models models
COPY services services
COPY routes routes
COPY migrations migrations
COPY static static
COPY templates templates
USER 10001:10001
CMD ["gunicorn","--no-control-socket","--bind=0.0.0.0:8080","--workers=1","--threads=4","--timeout=60","--access-logfile=-","--access-logformat=%(m)s %(s)s %(L)s","app:app"]
