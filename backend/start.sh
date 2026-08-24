#!/usr/bin/env bash
# Production start script for the FastAPI service on Render.
# Uses gunicorn with uvicorn workers.
set -e

# Persist uploads under a writable directory that survives restarts
# (Render's /var/data is a persistent disk on free/standard plans).
mkdir -p /var/data/uploads

# Boot the API. 2 workers is plenty for a low-traffic MVP; raise as needed.
exec gunicorn -k uvicorn.workers.UvicornWorker \
  -w 2 \
  -b 0.0.0.0:$PORT \
  --timeout 60 \
  --access-logfile - \
  --error-logfile - \
  app.main:app
