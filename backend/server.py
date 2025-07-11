from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from models.user import User, UserCreate, UserUpdate, TapRequest, PurchaseRequest, LeaderboardEntry
from services.game_service import GameService
import os
import logging
from pathlib import Path
from typing import List, Optional
from datetime import datetime

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Initialize game service
game_service = GameService()

# Create the main app
app = FastAPI(title="Spark Tapper API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@api_router.get("/")
async def root():
    return {"message": "Spark Tapper API is running!"}

@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate):
    """Create a new user"""
    try:
        # Check if user already exists
        existing_user = None
        if user_data.telegram_id:
            existing_user = await db.users.find_one({"telegram_id": user_data.telegram_id})
        
        if existing_user:
            return User(**existing_user)
        
        # Create new user
        user = game_service.create_new_user(user_data.username, user_data.telegram_id)
        user_dict = user.dict()
        
        # Insert to database
        await db.users.insert_one(user_dict)
        
        logger.info(f"Created new user: {user.username}")
        return user
        
    except Exception as e:
        logger.error(f"Error creating user: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    """Get user by ID"""
    try:
        user_doc = await db.users.find_one({"id": user_id})
        
        if not user_doc:
            raise HTTPException(status_code=404, detail="User not found")
        
        user = User(**user_doc)
        
        # Update energy and auto mining
        user = game_service.update_energy(user)
        user = game_service.apply_auto_mining(user)
        
        # Save updated user
        await db.users.replace_one({"id": user_id}, user.dict())
        
        return user
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting user: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/users/telegram/{telegram_id}", response_model=User)
async def get_user_by_telegram(telegram_id: str):
    """Get user by Telegram ID"""
    try:
        user_doc = await db.users.find_one({"telegram_id": telegram_id})
        
        if not user_doc:
            raise HTTPException(status_code=404, detail="User not found")
        
        user = User(**user_doc)
        
        # Update energy and auto mining
        user = game_service.update_energy(user)
        user = game_service.apply_auto_mining(user)
        
        # Save updated user
        await db.users.replace_one({"telegram_id": telegram_id}, user.dict())
        
        return user
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting user by telegram: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/tap")
async def tap(tap_request: TapRequest):
    """Process tap action"""
    try:
        user_doc = await db.users.find_one({"id": tap_request.user_id})
        
        if not user_doc:
            raise HTTPException(status_code=404, detail="User not found")
        
        user = User(**user_doc)
        
        # Process tap
        result = game_service.process_tap(user, tap_request.tap_count)
        
        if not result["success"]:
            raise HTTPException(status_code=400, detail=result["message"])
        
        # Save updated user
        await db.users.replace_one({"id": tap_request.user_id}, result["user"].dict())
        
        return {
            "success": True,
            "coins_earned": result["coins_earned"],
            "level_ups": result["level_ups"],
            "unlocked_achievements": result["unlocked_achievements"],
            "user": result["user"]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error processing tap: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/purchase")
async def purchase_item(purchase_request: PurchaseRequest):
    """Purchase shop item"""
    try:
        user_doc = await db.users.find_one({"id": purchase_request.user_id})
        
        if not user_doc:
            raise HTTPException(status_code=404, detail="User not found")
        
        user = User(**user_doc)
        
        # Process purchase
        result = game_service.purchase_item(user, purchase_request.item_id)
        
        if not result["success"]:
            raise HTTPException(status_code=400, detail=result["message"])
        
        # Save updated user
        await db.users.replace_one({"id": purchase_request.user_id}, result["user"].dict())
        
        return {
            "success": True,
            "message": result["message"],
            "user": result["user"]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error processing purchase: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/leaderboard", response_model=List[LeaderboardEntry])
async def get_leaderboard(limit: int = 10):
    """Get leaderboard"""
    try:
        users_docs = await db.users.find().to_list(1000)
        users = [User(**doc) for doc in users_docs]
        
        leaderboard = game_service.get_leaderboard(users, limit)
        
        return leaderboard
        
    except Exception as e:
        logger.error(f"Error getting leaderboard: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.put("/users/{user_id}", response_model=User)
async def update_user(user_id: str, user_update: UserUpdate):
    """Update user"""
    try:
        user_doc = await db.users.find_one({"id": user_id})
        
        if not user_doc:
            raise HTTPException(status_code=404, detail="User not found")
        
        user = User(**user_doc)
        
        # Update fields
        if user_update.username:
            user.username = user_update.username
        if user_update.game_state:
            user.game_state = user_update.game_state
        
        user.updated_at = datetime.utcnow()
        
        # Save updated user
        await db.users.replace_one({"id": user_id}, user.dict())
        
        return user
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating user: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str):
    """Delete user"""
    try:
        result = await db.users.delete_one({"id": user_id})
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="User not found")
        
        return {"success": True, "message": "User deleted"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting user: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Include the router in the main app
app.include_router(api_router)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)