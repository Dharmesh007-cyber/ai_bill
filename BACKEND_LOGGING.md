# Enhanced Backend Logging System

## Overview

Comprehensive file-based logging has been added to the CheckMyBill.AI backend. All application events are now logged to both console and rotating log files.

## What Was Added

### 1. Enhanced Logger Utility

**File:** [`app/utils/logger.py`](file:///e:/project/app/utils/logger.py)

**Features:**
- ✅ **Dual output** - Logs to both console AND files
- ✅ **Timestamped log files** - Each session gets unique filename
- ✅ **Automatic rotation** - Prevents disk space issues
- ✅ **Smart filtering** - Reduces noise from third-party libraries

**Log File Format:**
```
logs/checkmybill_YYYYMMDD_HHMMSS.log
```

Example: `checkmybill_20260402_121606.log`

### 2. Application Startup Logging

**File:** [`app/main.py`](file:///e:/project/app/main.py)

On startup, the backend now logs:
```
============================================================
Starting CheckMyBill.AI v1.0.0
Debug mode: False
OCR Model: qwen/qwen-2.5-vl-7b-instruct:free
LLM Model: qwen/qwen3.6-plus-preview:free
============================================================
Database initialized successfully
```

## Log Configuration

### File Rotation Settings
- **Max file size**: 10MB per log file
- **Backup count**: 5 most recent files (older auto-deleted)
- **Format**: `%(asctime)s - %(name)s - %(levelname)s - %(message)s`
- **Date format**: `YYYY-MM-DD HH:MM:SS`

### Log Levels by Component

| Component | Level | Reason |
|-----------|-------|--------|
| **Application** | INFO/DEBUG | Capture all business logic |
| **Uvicorn** | WARNING | Hide routine HTTP logs |
| **SQLAlchemy** | WARNING | Hide SQL queries |
| **Kombu/Celery** | ERROR | Hide Redis connection warnings |

## What Gets Logged

### Authentication Events
From [`app/api/auth.py`](file:///e:/project/app/api/auth.py):
```
2026-04-02 11:02:46 - app.api.auth - INFO - Registration attempt for email: sd@gmail.com
2026-04-02 11:02:47 - app.api.auth - INFO - User registered successfully: sd@gmail.com
2026-04-02 11:02:57 - app.api.auth - INFO - Login attempt for email: sd@gmail.com
2026-04-02 11:02:57 - app.api.auth - INFO - User logged in successfully: sd@gmail.com
2026-04-02 11:03:00 - app.api.auth - WARNING - Login failed - invalid credentials for: user@example.com
```

### Bill Upload & Processing
From [`app/api/bill.py`](file:///e:/project/app/api/bill.py):
```
2026-04-02 11:03:58 - app.api.bill - INFO - Bill upload request by user=sd@gmail.com - file=1000028776.jpeg
2026-04-02 11:04:05 - app.api.bill - INFO - OCR service called for bill_id=123
2026-04-02 11:04:10 - app.api.bill - INFO - Parsing bill text for bill_id=123
2026-04-02 11:04:15 - app.api.bill - INFO - Fraud detection completed for bill_id=123 - found 2 flags
2026-04-02 11:04:16 - app.api.bill - INFO - Bill processed inline - bill_id=123
```

### Analysis Requests
From [`app/api/analysis.py`](file:///e:/project/app/api/analysis.py):
```
2026-04-02 11:05:00 - app.api.analysis - INFO - Analysis request for bill_id=123 by user=sd@gmail.com
2026-04-02 11:05:01 - app.api.analysis - INFO - Analysis retrieved successfully for bill_id=123 - found 2 fraud flags
```

### Analytics Queries
From [`app/api/analytics.py`](file:///e:/project/app/api/analytics.py):
```
2026-04-02 11:10:00 - app.api.analytics - INFO - Disease analytics request by user=sd@gmail.com
2026-04-02 11:10:02 - app.api.analytics - INFO - Disease analytics retrieved successfully - 15 results
2026-04-02 11:10:05 - app.api.analytics - INFO - Doctor analytics request by user=sd@gmail.com
2026-04-02 11:10:07 - app.api.analytics - INFO - Doctor analytics retrieved successfully - 8 results
```

### Error Tracking
```
2026-04-02 11:15:00 - app.api.bill - ERROR - OCR HTTP error bill_id=124: {"error":{"message":"Model unavailable"}}
2026-04-02 11:15:01 - app.api.bill - ERROR - Parse failed bill_id=124: Invalid JSON structure
2026-04-02 11:15:02 - app.api.auth - WARNING - Login failed - invalid credentials for: wrong@email.com
```

## How to Access Logs

### Method 1: Docker Logs (Real-time Console)
```bash
# View live logs
docker-compose logs -f backend

# View last 100 lines
docker-compose logs --tail=100 backend
```

### Method 2: Inside Container (File System)
```bash
# List all log files
docker exec project-backend-1 ls -la logs/

# View latest log
docker exec project-backend-1 cat logs/checkmybill_20260402_121606.log

# Follow live updates
docker exec -it project-backend-1 tail -f logs/checkmybill_20260402_*.log
```

### Method 3: Host Machine (If Volume Mounted)
If you add this to docker-compose.yml:
```yaml
volumes:
  - ./logs:/app/logs
```

Then access logs directly at: `./logs/` on your host machine

## Log File Management

### Automatic Rotation
When a log file reaches 10MB:
1. Current file is closed
2. New timestamped file is created
3. Oldest file is deleted if more than 5 backups exist

### Manual Cleanup
To manually remove old logs:
```bash
# Remove all logs older than 7 days
docker exec project-backend-1 find logs -name "*.log" -mtime +7 -delete
```

## Debug Mode

Enable verbose logging by setting `debug=True` in `.env`:

```env
DEBUG=True
```

This changes log level from INFO to DEBUG, showing:
- Token validation details
- Database query execution
- Intermediate processing steps

## Security Notes

✅ **What IS logged:**
- User emails (for audit)
- Bill IDs
- API endpoints accessed
- Errors and warnings
- Processing timestamps

❌ **What is NOT logged:**
- Passwords
- JWT tokens
- Full request/response bodies
- Sensitive personal data

## Example Log Timeline

Complete user journey from login to analysis:

```
2026-04-02 12:16:06 - app.main - INFO - Starting CheckMyBill.AI v1.0.0
2026-04-02 12:16:06 - app.main - INFO - Database initialized successfully

# User Registration
2026-04-02 12:20:00 - app.api.auth - INFO - Registration attempt for email: newuser@gmail.com
2026-04-02 12:20:01 - app.api.auth - INFO - User registered successfully: newuser@gmail.com

# User Login
2026-04-02 12:20:30 - app.api.auth - INFO - Login attempt for email: newuser@gmail.com
2026-04-02 12:20:31 - app.api.auth - INFO - User logged in successfully: newuser@gmail.com

# Bill Upload
2026-04-02 12:21:00 - app.api.bill - INFO - Bill upload request by user=newuser@gmail.com - file=bill.pdf
2026-04-02 12:21:01 - app.api.bill - INFO - Bill uploaded successfully - bill_id=150, file=bill.pdf
2026-04-02 12:21:02 - app.api.bill - INFO - OCR service called for bill_id=150
2026-04-02 12:21:05 - app.api.bill - INFO - Extracted 2500 characters from bill
2026-04-02 12:21:06 - app.api.bill - INFO - Parsing bill text for bill_id=150
2026-04-02 12:21:08 - app.api.bill - INFO - Found 15 line items in bill
2026-04-02 12:21:09 - app.api.bill - INFO - Fraud detection completed for bill_id=150 - found 1 flags
2026-04-02 12:21:10 - app.api.bill - INFO - Bill processed inline - bill_id=150

# Analysis View
2026-04-02 12:22:00 - app.api.analysis - INFO - Analysis request for bill_id=150 by user=newuser@gmail.com
2026-04-02 12:22:01 - app.api.analysis - INFO - Analysis retrieved successfully for bill_id=150 - found 1 fraud flags

# Fraud Check
2026-04-02 12:22:30 - app.api.fraud - INFO - Fraud flags retrieval request for bill_id=150 by user=newuser@gmail.com
2026-04-02 12:22:31 - app.api.fraud - INFO - Fraud flags retrieved successfully for bill_id=150 - 1 flags found
```

## Benefits

### For Development
- 🔍 **Easy debugging** - See exactly what happened and when
- 🐛 **Error tracking** - Identify root causes quickly
- 📊 **Usage patterns** - Understand how users interact with the system
- ⚡ **Performance monitoring** - Spot slow operations

### For Production
- 📈 **Audit trail** - Complete record of all user actions
- 🔒 **Security monitoring** - Detect suspicious activities
- 🎯 **Issue diagnosis** - Troubleshoot without reproducing locally
- 📝 **Compliance** - Meet regulatory logging requirements

## Summary

✅ **Enhanced logging** - Comprehensive file-based logging with rotation  
✅ **Smart filtering** - Reduces noise, focuses on what matters  
✅ **Automatic management** - Rotates files, prevents disk overflow  
✅ **Security conscious** - Logs actions without exposing sensitive data  
✅ **Production ready** - Suitable for deployment and compliance  

All backend activities are now fully logged and traceable! 🎉
