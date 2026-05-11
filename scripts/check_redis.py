"""Script to check Redis connectivity and Celery worker status."""
import sys
import redis
from app.core.config import settings


def check_redis():
    """Test Redis connection."""
    print("=" * 60)
    print("Checking Redis Connection...")
    print("=" * 60)
    
    try:
        # Parse Redis URL
        redis_url = settings.redis_url
        print(f"Redis URL: {redis_url}")
        
        # Create Redis client
        r = redis.from_url(redis_url)
        
        # Test connection
        r.ping()
        print("✅ Redis connection successful!")
        
        # Get Redis info
        info = r.info('server')
        print(f"Redis version: {info.get('redis_version', 'unknown')}")
        print(f"Redis mode: {info.get('redis_mode', 'unknown')}")
        
        # Check keys
        keys_count = r.dbsize()
        print(f"Keys in database: {keys_count}")
        
        return True
        
    except redis.ConnectionError as e:
        print(f"❌ Redis connection failed: {e}")
        print("\nMake sure Redis is running:")
        print("  - Docker: docker-compose up -d redis")
        print("  - Local: redis-server")
        return False
        
    except Exception as e:
        print(f"❌ Error: {e}")
        return False


def main():
    """Run all checks."""
    success = check_redis()
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
