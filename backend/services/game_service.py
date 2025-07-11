from datetime import datetime, timedelta
from typing import List, Optional
from models.user import User, GameState, Achievement, ShopItem, LeaderboardEntry
import asyncio
import math

class GameService:
    def __init__(self):
        self.default_achievements = [
            Achievement(
                id="first_tap",
                name="Перший тап",
                description="Зробити перший тап",
                reward=50,
                unlock_condition="total_taps",
                required_progress=1
            ),
            Achievement(
                id="hundred_taps",
                name="Сотня тапів",
                description="Зробити 100 тапів",
                reward=100,
                unlock_condition="total_taps",
                required_progress=100
            ),
            Achievement(
                id="thousand_taps",
                name="Тисяча тапів",
                description="Зробити 1000 тапів",
                reward=500,
                unlock_condition="total_taps",
                required_progress=1000
            ),
            Achievement(
                id="millionaire",
                name="Мільйонер",
                description="Накопичити 1,000,000 монет",
                reward=1000,
                unlock_condition="total_balance",
                required_progress=1000000
            ),
            Achievement(
                id="sprinter",
                name="Спринтер",
                description="Досягти 10 рівня",
                reward=200,
                unlock_condition="level",
                required_progress=10
            )
        ]
        
        self.default_shop_items = [
            ShopItem(
                id="powerful_finger",
                name="Потужний палець",
                description="Збільшує монети за тап на +2",
                base_price=100,
                current_price=100,
                coins_per_tap_bonus=2
            ),
            ShopItem(
                id="energy_booster",
                name="Енергетичний бустер",
                description="Збільшує максимальну енергію на +20",
                base_price=500,
                current_price=500,
                energy_bonus=20
            ),
            ShopItem(
                id="auto_miner",
                name="Автоматичний майнер",
                description="Збільшує пасивний дохід на +1/сек",
                base_price=1000,
                current_price=1000,
                auto_mine_bonus=1
            ),
            ShopItem(
                id="turbo_tap",
                name="Турбо тап",
                description="Збільшує монети за тап на +5",
                base_price=2500,
                current_price=2500,
                coins_per_tap_bonus=5
            ),
            ShopItem(
                id="mega_battery",
                name="Мега батарея",
                description="Збільшує максимальну енергію на +50",
                base_price=5000,
                current_price=5000,
                energy_bonus=50
            )
        ]

    def create_new_user(self, username: str, telegram_id: Optional[str] = None) -> User:
        """Create a new user with default game state"""
        user = User(
            telegram_id=telegram_id,
            username=username,
            achievements=self.default_achievements.copy(),
            shop_items=self.default_shop_items.copy()
        )
        return user

    def update_energy(self, user: User) -> User:
        """Update energy based on time passed"""
        now = datetime.utcnow()
        time_diff = now - user.game_state.last_energy_update
        
        # Regenerate 1 energy every 2 seconds
        energy_to_add = int(time_diff.total_seconds() / 2)
        
        if energy_to_add > 0:
            user.game_state.energy = min(
                user.game_state.max_energy,
                user.game_state.energy + energy_to_add
            )
            user.game_state.last_energy_update = now
        
        return user

    def process_tap(self, user: User, tap_count: int = 1) -> dict:
        """Process tap action"""
        user = self.update_energy(user)
        
        total_energy_cost = user.game_state.tap_cost * tap_count
        
        if user.game_state.energy < total_energy_cost:
            return {
                "success": False,
                "message": "Недостатньо енергії",
                "user": user
            }
        
        # Process taps
        coins_earned = user.game_state.coins_per_tap * tap_count
        user.game_state.balance += coins_earned
        user.game_state.energy -= total_energy_cost
        user.game_state.total_taps += tap_count
        user.game_state.experience += tap_count
        
        # Check for level up
        level_ups = 0
        while user.game_state.experience >= user.game_state.experience_to_next_level:
            user.game_state.experience -= user.game_state.experience_to_next_level
            user.game_state.level += 1
            user.game_state.coins_per_tap += 1
            user.game_state.experience_to_next_level = user.game_state.level * 100
            level_ups += 1
        
        # Check achievements
        unlocked_achievements = self.check_achievements(user)
        
        user.updated_at = datetime.utcnow()
        
        return {
            "success": True,
            "coins_earned": coins_earned,
            "level_ups": level_ups,
            "unlocked_achievements": unlocked_achievements,
            "user": user
        }

    def check_achievements(self, user: User) -> List[Achievement]:
        """Check and unlock achievements"""
        unlocked = []
        
        for achievement in user.achievements:
            if achievement.unlocked:
                continue
                
            progress = 0
            if achievement.unlock_condition == "total_taps":
                progress = user.game_state.total_taps
            elif achievement.unlock_condition == "total_balance":
                progress = user.game_state.balance
            elif achievement.unlock_condition == "level":
                progress = user.game_state.level
            
            achievement.current_progress = progress
            
            if progress >= achievement.required_progress:
                achievement.unlocked = True
                user.game_state.balance += achievement.reward
                unlocked.append(achievement)
        
        return unlocked

    def purchase_item(self, user: User, item_id: str) -> dict:
        """Purchase shop item"""
        user = self.update_energy(user)
        
        # Find item
        item = None
        for shop_item in user.shop_items:
            if shop_item.id == item_id:
                item = shop_item
                break
        
        if not item:
            return {
                "success": False,
                "message": "Товар не знайдено",
                "user": user
            }
        
        if user.game_state.balance < item.current_price:
            return {
                "success": False,
                "message": "Недостатньо коштів",
                "user": user
            }
        
        if item.level >= item.max_level:
            return {
                "success": False,
                "message": "Максимальний рівень досягнуто",
                "user": user
            }
        
        # Purchase item
        user.game_state.balance -= item.current_price
        
        # Apply bonuses
        user.game_state.coins_per_tap += item.coins_per_tap_bonus
        user.game_state.max_energy += item.energy_bonus
        user.game_state.auto_mine_rate += item.auto_mine_bonus
        
        # Update item
        item.level += 1
        item.current_price = int(item.base_price * (1.5 ** item.level))
        
        user.updated_at = datetime.utcnow()
        
        return {
            "success": True,
            "message": "Покращення куплено",
            "user": user
        }

    def get_leaderboard(self, users: List[User], limit: int = 10) -> List[LeaderboardEntry]:
        """Generate leaderboard"""
        sorted_users = sorted(users, key=lambda u: u.game_state.balance, reverse=True)
        
        leaderboard = []
        for i, user in enumerate(sorted_users[:limit]):
            entry = LeaderboardEntry(
                user_id=user.id,
                username=user.username,
                level=user.game_state.level,
                balance=user.game_state.balance,
                total_taps=user.game_state.total_taps,
                rank=i + 1
            )
            leaderboard.append(entry)
        
        return leaderboard

    def apply_auto_mining(self, user: User) -> User:
        """Apply auto mining rewards"""
        if user.game_state.auto_mine_rate <= 0:
            return user
        
        now = datetime.utcnow()
        time_diff = now - user.updated_at
        
        # Apply auto mining every second
        seconds_passed = int(time_diff.total_seconds())
        if seconds_passed > 0:
            coins_earned = user.game_state.auto_mine_rate * seconds_passed
            user.game_state.balance += coins_earned
            user.updated_at = now
        
        return user