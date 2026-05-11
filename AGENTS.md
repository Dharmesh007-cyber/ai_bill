# AGENT.md

## project structure 
E:/project
├── .claude/
│   └── settings.local.json
├── .env
├── .env.example
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── analysis.py
│   │   │   ├── analytics.py
│   │   │   ├── auth.py
│   │   │   ├── bill.py
│   │   │   ├── deps.py
│   │   │   ├── dispute.py
│   │   │   └── fraud.py
│   │   ├── core/ (config.py, security.py)
│   │   ├── db/ (base.py, session.py)
│   │   ├── models/ (bill.py, medical.py, patient.py, user.py)
│   │   ├── schemas/ (analytics.py, auth.py, bill.py, common.py, disease.py, user.py)
│   │   ├── services/ (analytics.py, billing.py, dispute.py, fraud.py, openrouter.py)
│   │   ├── utils/ (logger.py, ocr_fallback.py, storage.py)
│   │   └── workers/ (celery_app.py, tasks.py)
│   └── logs/
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── package-lock.json
│   ├── index.html
│   ├── public/ (favicon.svg, icons.svg)
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── dashboard.css
│   │   ├── api.js
│   │   ├   index.css
│   │   ├── main.jsx
│   │   └── assets/ (hero.png, react.svg, vite.svg)
│   └── nginx.conf
├── logs/ (many timestamped .log files)
├── scripts/ (check_redis.py)
├── reset_users.py
├── test_features.py
└── docs/notes: AGENTS.md, ASYNC_FIX.md, BACKEND_LOGGING.md, CELERY_FIX.md, FEATURE_VERIFICATION.md,
    LOGGING_IMPLEMENTATION.md, UPLOAD_FIX.md