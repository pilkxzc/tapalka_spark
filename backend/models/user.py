from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
import uuid

class GameState(BaseModel):
    balance: int = 0
    energy: int = 100
    max_energy: int = 100
    level: int = 1
    experience: int = 0
    experience_to_next_level: int = 100
    coins_per_tap: int = 1
    tap_cost: int = 1
    total_taps: int = 0
    auto_mine_rate: int = 0
    last_energy_update: datetime = Field(default_factory=datetime.utcnow)

class Achievement(BaseModel):
    id: str
    name: str
    description: str
    unlocked: bool = False
    reward: int = 0
    unlock_condition: str
    current_progress: int = 0
    required_progress: int = 0

class ShopItem(BaseModel):
    id: str
    name: str
    description: str
    base_price: int
    current_price: int
    level: int = 1
    coins_per_tap_bonus: int = 0
    energy_bonus: int = 0
    auto_mine_bonus: int = 0
    max_level: int = 50

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    telegram_id: Optional[str] = None
    username: str
    game_state: GameState = Field(default_factory=GameState)
    achievements: List[Achievement] = []
    shop_items: List[ShopItem] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class UserCreate(BaseModel):
    telegram_id: Optional[str] = None
    username: str

class UserUpdate(BaseModel):
    username: Optional[str] = None
    game_state: Optional[GameState] = None

class TapRequest(BaseModel):
    user_id: str
    tap_count: int = 1

class PurchaseRequest(BaseModel):
    user_id: str
    item_id: str

class LeaderboardEntry(BaseModel):
    user_id: str
    username: str
    level: int
    balance: int
    total_taps: int
    rank: int