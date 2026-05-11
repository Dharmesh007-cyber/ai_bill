"""Delete all users from database."""
import asyncio
from app.db.session import AsyncSessionLocal, engine, Base
from app.models import user, patient, medical, bill
from app.models.user import User

async def delete_users():
    # Ensure tables exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    print("Deleting all users...")
    
    async with AsyncSessionLocal() as session:
        # Delete all users
        result = await session.execute(User.__table__.delete())
        await session.commit()
        deleted_count = result.rowcount
        print(f"✓ Deleted {deleted_count} user(s)")
        print("You can now register a new account!")

if __name__ == "__main__":
    asyncio.run(delete_users())
