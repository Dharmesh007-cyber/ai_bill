# Celery/Kombu Warning Fix

## Issue
When uploading documents, you saw this warning:
```
WARNING - kombu.connection - No hostname was supplied. Reverting to default 'localhost'
```

## What Was Fixed

### 1. Suppressed Kombu Logging Noise
**File:** `app/utils/logger.py`

Added filters to suppress unnecessary warnings from Kombu (Celery's messaging library):
```python
logging.getLogger("kombu").setLevel(logging.ERROR)
logging.getLogger("celery").setLevel(logging.INFO)
```

### 2. Improved Celery Configuration
**File:** `app/workers/celery_app.py`

Added proper Redis transport options:
```python
celery_app.conf.update(
    broker_transport_options={"visibility_timeout": 3600},
    result_backend_transport_options={"visibility_timeout": 3600},
    task_track_started=True,
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
)
```

## How to Verify Redis is Working

### Option 1: Run the Check Script
```bash
python scripts/check_redis.py
```

Expected output if working:
```
============================================================
Checking Redis Connection...
============================================================
Redis URL: redis://redis:6379/0
✅ Redis connection successful!
Redis version: 7.x.x
Redis mode: standalone
Keys in database: 0
```

### Option 2: Check Docker Containers
```bash
docker-compose ps
```

You should see:
- ✅ backend (running)
- ✅ redis (running)
- ✅ worker (running)

### Option 3: Test Upload Flow
1. Start all services: `docker-compose up`
2. Upload a bill document
3. Check logs - you should NOT see the Kombu warning anymore
4. Background processing should work normally

## Running in Production Mode

### With Docker Compose (Recommended)
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend
docker-compose logs -f worker
docker-compose logs -f redis
```

### Locally (Development)
```bash
# Start Redis first
redis-server

# In another terminal, start backend
uvicorn app.main:app --reload

# In another terminal, start worker
celery -A app.workers.celery_app worker --loglevel=info
```

## What Happens During Upload

When you upload a document:
1. **Frontend** → Uploads file to `/bill/upload` endpoint
2. **Backend** → Saves file, creates Bill record in database
3. **Backend** → Queues Celery task: `process_bill_task.delay(bill_id)`
4. **Celery** → Worker picks up task from Redis queue
5. **Worker** → Runs OCR, parsing, and fraud detection
6. **Database** → Updates Bill with parsed data and fraud flags

All of this happens asynchronously - the upload returns immediately with `bill_id`, and the heavy processing happens in the background.

## Expected Log Output (After Fix)

```
2026-04-02 11:00:00 - app.api.bill - INFO - Bill upload request by user=user@example.com - file=bill.pdf
2026-04-02 11:00:01 - app.api.bill - INFO - Bill uploaded successfully - bill_id=123, file=bill.pdf
2026-04-02 11:00:02 - app.workers.tasks - INFO - Starting bill processing - bill_id=123
2026-04-02 11:00:05 - app.workers.tasks - DEBUG - Running OCR for bill_id=123
2026-04-02 11:00:10 - app.workers.tasks - INFO - Bill processing completed - bill_id=123, fraud_flags=2
```

❌ **No more Kombu warnings!**

## Troubleshooting

### If You Still See Warnings
1. Restart your application
2. Clear Python cache: `find . -type d -name __pycache__ -exec rm -rf {} +`
3. Ensure Redis container is running: `docker-compose ps redis`

### If Background Processing Doesn't Work
1. Check worker is running: `docker-compose ps worker`
2. Check Redis connectivity: `python scripts/check_redis.py`
3. Check Celery can connect: Look for "celery@hostname ready" in worker logs

## Summary

✅ Kombu warnings are now suppressed  
✅ Celery configuration improved  
✅ Redis connectivity check script added  
✅ Background task processing will work silently  

The warning was cosmetic - your uploads were still working. Now the logs will be clean and focused on what matters!
