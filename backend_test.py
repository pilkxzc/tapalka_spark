#!/usr/bin/env python3
"""
Comprehensive Backend API Test Suite for Spark Tapper
Tests all endpoints, game mechanics, and edge cases
"""

import requests
import json
import time
import os
from datetime import datetime
from typing import Dict, List, Any

# Load environment variables
from dotenv import load_dotenv
load_dotenv('/app/frontend/.env')

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'http://localhost:8001')
API_BASE = f"{BACKEND_URL}/api"

class SparkTapperTester:
    def __init__(self):
        self.test_users = []
        self.test_results = {
            'passed': 0,
            'failed': 0,
            'errors': []
        }
        
    def log_result(self, test_name: str, success: bool, message: str = ""):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name}")
        if message:
            print(f"   {message}")
        
        if success:
            self.test_results['passed'] += 1
        else:
            self.test_results['failed'] += 1
            self.test_results['errors'].append(f"{test_name}: {message}")
    
    def make_request(self, method: str, endpoint: str, data: Dict = None) -> Dict:
        """Make HTTP request with error handling"""
        url = f"{API_BASE}{endpoint}"
        try:
            if method == 'GET':
                response = requests.get(url)
            elif method == 'POST':
                response = requests.post(url, json=data)
            elif method == 'PUT':
                response = requests.put(url, json=data)
            elif method == 'DELETE':
                response = requests.delete(url)
            
            return {
                'status_code': response.status_code,
                'data': response.json() if response.content else {},
                'success': response.status_code < 400
            }
        except Exception as e:
            return {
                'status_code': 500,
                'data': {'error': str(e)},
                'success': False
            }
    
    def test_api_health(self):
        """Test API health endpoint"""
        print("\n=== Testing API Health ===")
        
        result = self.make_request('GET', '/')
        self.log_result(
            "API Health Check",
            result['success'] and result['status_code'] == 200,
            f"Status: {result['status_code']}, Response: {result['data']}"
        )
    
    def test_user_creation(self):
        """Test user creation endpoint"""
        print("\n=== Testing User Creation ===")
        
        # Test 1: Create user with telegram ID
        user_data = {
            "username": "SparkMaster2024",
            "telegram_id": "telegram_123456"
        }
        
        result = self.make_request('POST', '/users', user_data)
        if result['success']:
            user = result['data']
            self.test_users.append(user)
            self.log_result(
                "Create User with Telegram ID",
                True,
                f"Created user: {user['username']} (ID: {user['id']})"
            )
            
            # Verify user structure
            required_fields = ['id', 'username', 'game_state', 'achievements', 'shop_items']
            has_all_fields = all(field in user for field in required_fields)
            self.log_result(
                "User Structure Validation",
                has_all_fields,
                f"Missing fields: {[f for f in required_fields if f not in user]}" if not has_all_fields else "All required fields present"
            )
            
            # Verify game state initialization
            game_state = user['game_state']
            expected_defaults = {
                'balance': 0,
                'energy': 100,
                'max_energy': 100,
                'level': 1,
                'experience': 0,
                'coins_per_tap': 1,
                'total_taps': 0
            }
            
            defaults_correct = all(game_state.get(key) == value for key, value in expected_defaults.items())
            self.log_result(
                "Game State Initialization",
                defaults_correct,
                f"Game state: {game_state}" if not defaults_correct else "All defaults correct"
            )
            
        else:
            self.log_result(
                "Create User with Telegram ID",
                False,
                f"Status: {result['status_code']}, Error: {result['data']}"
            )
        
        # Test 2: Create user without telegram ID
        user_data2 = {
            "username": "EnergyTapper"
        }
        
        result2 = self.make_request('POST', '/users', user_data2)
        if result2['success']:
            user2 = result2['data']
            self.test_users.append(user2)
            self.log_result(
                "Create User without Telegram ID",
                True,
                f"Created user: {user2['username']} (ID: {user2['id']})"
            )
        else:
            self.log_result(
                "Create User without Telegram ID",
                False,
                f"Status: {result2['status_code']}, Error: {result2['data']}"
            )
        
        # Test 3: Create duplicate telegram user (should return existing)
        if self.test_users:
            duplicate_data = {
                "username": "DuplicateUser",
                "telegram_id": "telegram_123456"
            }
            
            result3 = self.make_request('POST', '/users', duplicate_data)
            if result3['success']:
                duplicate_user = result3['data']
                is_same_user = duplicate_user['id'] == self.test_users[0]['id']
                self.log_result(
                    "Duplicate Telegram User Handling",
                    is_same_user,
                    f"Returned existing user: {is_same_user}"
                )
            else:
                self.log_result(
                    "Duplicate Telegram User Handling",
                    False,
                    f"Status: {result3['status_code']}, Error: {result3['data']}"
                )
    
    def test_user_retrieval(self):
        """Test user retrieval endpoints"""
        print("\n=== Testing User Retrieval ===")
        
        if not self.test_users:
            self.log_result("User Retrieval", False, "No test users available")
            return
        
        user = self.test_users[0]
        
        # Test 1: Get user by ID
        result = self.make_request('GET', f'/users/{user["id"]}')
        self.log_result(
            "Get User by ID",
            result['success'] and result['data']['id'] == user['id'],
            f"Status: {result['status_code']}"
        )
        
        # Test 2: Get user by Telegram ID
        if user.get('telegram_id'):
            result2 = self.make_request('GET', f'/users/telegram/{user["telegram_id"]}')
            self.log_result(
                "Get User by Telegram ID",
                result2['success'] and result2['data']['id'] == user['id'],
                f"Status: {result2['status_code']}"
            )
        
        # Test 3: Get non-existent user
        result3 = self.make_request('GET', '/users/non-existent-id')
        self.log_result(
            "Get Non-existent User",
            result3['status_code'] == 404,
            f"Status: {result3['status_code']} (should be 404)"
        )
    
    def test_tap_mechanics(self):
        """Test tap functionality and game mechanics"""
        print("\n=== Testing Tap Mechanics ===")
        
        if not self.test_users:
            self.log_result("Tap Mechanics", False, "No test users available")
            return
        
        user = self.test_users[0]
        user_id = user['id']
        
        # Test 1: Single tap
        tap_data = {
            "user_id": user_id,
            "tap_count": 1
        }
        
        result = self.make_request('POST', '/tap', tap_data)
        if result['success']:
            tap_response = result['data']
            self.log_result(
                "Single Tap",
                tap_response['success'] and tap_response['coins_earned'] > 0,
                f"Coins earned: {tap_response['coins_earned']}, Energy used: 1"
            )
            
            # Update user data for next tests
            user = tap_response['user']
            self.test_users[0] = user
            
        else:
            self.log_result(
                "Single Tap",
                False,
                f"Status: {result['status_code']}, Error: {result['data']}"
            )
        
        # Test 2: Multiple taps
        tap_data_multi = {
            "user_id": user_id,
            "tap_count": 5
        }
        
        result2 = self.make_request('POST', '/tap', tap_data_multi)
        if result2['success']:
            tap_response2 = result2['data']
            expected_coins = user['game_state']['coins_per_tap'] * 5
            self.log_result(
                "Multiple Taps",
                tap_response2['coins_earned'] == expected_coins,
                f"Expected: {expected_coins}, Got: {tap_response2['coins_earned']}"
            )
            
            user = tap_response2['user']
            self.test_users[0] = user
            
        else:
            self.log_result(
                "Multiple Taps",
                False,
                f"Status: {result2['status_code']}, Error: {result2['data']}"
            )
        
        # Test 3: Insufficient energy
        # Drain energy first
        current_energy = user['game_state']['energy']
        if current_energy > 0:
            drain_taps = current_energy + 10  # More than available energy
            tap_data_drain = {
                "user_id": user_id,
                "tap_count": drain_taps
            }
            
            result3 = self.make_request('POST', '/tap', tap_data_drain)
            self.log_result(
                "Insufficient Energy Handling",
                not result3['success'] and result3['status_code'] == 400,
                f"Status: {result3['status_code']} (should be 400)"
            )
    
    def test_level_up_mechanics(self):
        """Test level up mechanics"""
        print("\n=== Testing Level Up Mechanics ===")
        
        if not self.test_users:
            self.log_result("Level Up Mechanics", False, "No test users available")
            return
        
        # Create a new user for level up testing
        level_user_data = {
            "username": "LevelUpTester",
            "telegram_id": "level_test_123"
        }
        
        result = self.make_request('POST', '/users', level_user_data)
        if not result['success']:
            self.log_result("Level Up Test Setup", False, "Could not create test user")
            return
        
        level_user = result['data']
        user_id = level_user['id']
        
        # Perform enough taps to level up (need 100 experience for level 2)
        initial_level = level_user['game_state']['level']
        taps_needed = 100  # Each tap gives 1 experience
        
        # Do taps in batches to avoid energy issues
        total_level_ups = 0
        for batch in range(10):  # 10 taps per batch
            tap_data = {
                "user_id": user_id,
                "tap_count": 10
            }
            
            result = self.make_request('POST', '/tap', tap_data)
            if result['success']:
                total_level_ups += result['data']['level_ups']
                level_user = result['data']['user']
                
                # Wait a bit for energy regeneration
                time.sleep(1)
            else:
                break
        
        final_level = level_user['game_state']['level']
        level_increased = final_level > initial_level
        
        self.log_result(
            "Level Up Mechanics",
            level_increased and total_level_ups > 0,
            f"Level: {initial_level} → {final_level}, Level ups: {total_level_ups}"
        )
        
        # Test coins per tap increase
        expected_coins_per_tap = initial_level + (final_level - initial_level)
        actual_coins_per_tap = level_user['game_state']['coins_per_tap']
        
        self.log_result(
            "Coins Per Tap Increase",
            actual_coins_per_tap >= expected_coins_per_tap,
            f"Expected: ≥{expected_coins_per_tap}, Got: {actual_coins_per_tap}"
        )
    
    def test_shop_mechanics(self):
        """Test shop purchase mechanics"""
        print("\n=== Testing Shop Mechanics ===")
        
        if not self.test_users:
            self.log_result("Shop Mechanics", False, "No test users available")
            return
        
        # Create a rich user for shop testing
        rich_user_data = {
            "username": "RichTapper",
            "telegram_id": "rich_test_456"
        }
        
        result = self.make_request('POST', '/users', rich_user_data)
        if not result['success']:
            self.log_result("Shop Test Setup", False, "Could not create test user")
            return
        
        rich_user = result['data']
        user_id = rich_user['id']
        
        # Give user some coins by tapping
        for _ in range(20):  # Multiple tap sessions
            tap_data = {
                "user_id": user_id,
                "tap_count": 5
            }
            
            result = self.make_request('POST', '/tap', tap_data)
            if result['success']:
                rich_user = result['data']['user']
                time.sleep(0.5)  # Brief pause for energy regen
            else:
                break
        
        initial_balance = rich_user['game_state']['balance']
        initial_coins_per_tap = rich_user['game_state']['coins_per_tap']
        
        # Test 1: Purchase valid item
        if rich_user['shop_items']:
            item_to_buy = rich_user['shop_items'][0]  # First item
            item_id = item_to_buy['id']
            item_price = item_to_buy['current_price']
            
            if initial_balance >= item_price:
                purchase_data = {
                    "user_id": user_id,
                    "item_id": item_id
                }
                
                result = self.make_request('POST', '/purchase', purchase_data)
                if result['success']:
                    purchase_response = result['data']
                    updated_user = purchase_response['user']
                    
                    balance_decreased = updated_user['game_state']['balance'] == initial_balance - item_price
                    bonus_applied = updated_user['game_state']['coins_per_tap'] > initial_coins_per_tap
                    
                    self.log_result(
                        "Valid Item Purchase",
                        purchase_response['success'] and balance_decreased,
                        f"Balance: {initial_balance} → {updated_user['game_state']['balance']}"
                    )
                    
                    self.log_result(
                        "Item Bonus Application",
                        bonus_applied,
                        f"Coins per tap: {initial_coins_per_tap} → {updated_user['game_state']['coins_per_tap']}"
                    )
                    
                    rich_user = updated_user
                    
                else:
                    self.log_result(
                        "Valid Item Purchase",
                        False,
                        f"Status: {result['status_code']}, Error: {result['data']}"
                    )
            else:
                self.log_result(
                    "Shop Test Setup",
                    False,
                    f"User doesn't have enough coins: {initial_balance} < {item_price}"
                )
        
        # Test 2: Purchase with insufficient funds
        expensive_item = None
        for item in rich_user['shop_items']:
            if item['current_price'] > rich_user['game_state']['balance']:
                expensive_item = item
                break
        
        if expensive_item:
            purchase_data = {
                "user_id": user_id,
                "item_id": expensive_item['id']
            }
            
            result = self.make_request('POST', '/purchase', purchase_data)
            self.log_result(
                "Insufficient Funds Purchase",
                not result['success'] and result['status_code'] == 400,
                f"Status: {result['status_code']} (should be 400)"
            )
        
        # Test 3: Purchase non-existent item
        purchase_data = {
            "user_id": user_id,
            "item_id": "non_existent_item"
        }
        
        result = self.make_request('POST', '/purchase', purchase_data)
        self.log_result(
            "Non-existent Item Purchase",
            not result['success'] and result['status_code'] == 400,
            f"Status: {result['status_code']} (should be 400)"
        )
    
    def test_achievements(self):
        """Test achievement unlocking"""
        print("\n=== Testing Achievement System ===")
        
        # Create user for achievement testing
        achievement_user_data = {
            "username": "AchievementHunter",
            "telegram_id": "achievement_test_789"
        }
        
        result = self.make_request('POST', '/users', achievement_user_data)
        if not result['success']:
            self.log_result("Achievement Test Setup", False, "Could not create test user")
            return
        
        achievement_user = result['data']
        user_id = achievement_user['id']
        
        # Test first tap achievement
        tap_data = {
            "user_id": user_id,
            "tap_count": 1
        }
        
        result = self.make_request('POST', '/tap', tap_data)
        if result['success']:
            tap_response = result['data']
            unlocked_achievements = tap_response['unlocked_achievements']
            
            first_tap_unlocked = any(
                achievement['id'] == 'first_tap' 
                for achievement in unlocked_achievements
            )
            
            self.log_result(
                "First Tap Achievement",
                first_tap_unlocked,
                f"Unlocked achievements: {[a['name'] for a in unlocked_achievements]}"
            )
            
            achievement_user = tap_response['user']
        else:
            self.log_result(
                "First Tap Achievement",
                False,
                f"Tap failed: {result['data']}"
            )
    
    def test_leaderboard(self):
        """Test leaderboard functionality"""
        print("\n=== Testing Leaderboard ===")
        
        result = self.make_request('GET', '/leaderboard')
        if result['success']:
            leaderboard = result['data']
            
            is_list = isinstance(leaderboard, list)
            has_ranking = all('rank' in entry for entry in leaderboard) if is_list else False
            is_sorted = all(
                leaderboard[i]['balance'] >= leaderboard[i+1]['balance']
                for i in range(len(leaderboard)-1)
            ) if len(leaderboard) > 1 else True
            
            self.log_result(
                "Leaderboard Structure",
                is_list and has_ranking,
                f"Type: {type(leaderboard)}, Entries: {len(leaderboard) if is_list else 0}"
            )
            
            self.log_result(
                "Leaderboard Sorting",
                is_sorted,
                f"Properly sorted by balance: {is_sorted}"
            )
            
        else:
            self.log_result(
                "Leaderboard Retrieval",
                False,
                f"Status: {result['status_code']}, Error: {result['data']}"
            )
    
    def test_user_update_delete(self):
        """Test user update and delete operations"""
        print("\n=== Testing User Update/Delete ===")
        
        if not self.test_users:
            self.log_result("User Update/Delete", False, "No test users available")
            return
        
        user = self.test_users[-1]  # Use last test user
        user_id = user['id']
        
        # Test update
        update_data = {
            "username": "UpdatedUsername"
        }
        
        result = self.make_request('PUT', f'/users/{user_id}', update_data)
        if result['success']:
            updated_user = result['data']
            name_updated = updated_user['username'] == "UpdatedUsername"
            
            self.log_result(
                "User Update",
                name_updated,
                f"Username: {user['username']} → {updated_user['username']}"
            )
        else:
            self.log_result(
                "User Update",
                False,
                f"Status: {result['status_code']}, Error: {result['data']}"
            )
        
        # Test delete
        result = self.make_request('DELETE', f'/users/{user_id}')
        self.log_result(
            "User Delete",
            result['success'] and result['status_code'] == 200,
            f"Status: {result['status_code']}"
        )
        
        # Verify deletion
        result = self.make_request('GET', f'/users/{user_id}')
        self.log_result(
            "User Delete Verification",
            result['status_code'] == 404,
            f"Status: {result['status_code']} (should be 404)"
        )
    
    def test_energy_regeneration(self):
        """Test energy regeneration over time"""
        print("\n=== Testing Energy Regeneration ===")
        
        if not self.test_users:
            self.log_result("Energy Regeneration", False, "No test users available")
            return
        
        user = self.test_users[0]
        user_id = user['id']
        
        # Drain some energy
        tap_data = {
            "user_id": user_id,
            "tap_count": 10
        }
        
        result = self.make_request('POST', '/tap', tap_data)
        if result['success']:
            drained_user = result['data']['user']
            initial_energy = drained_user['game_state']['energy']
            
            # Wait for energy regeneration (1 energy per 2 seconds)
            print("   Waiting 5 seconds for energy regeneration...")
            time.sleep(5)
            
            # Get user again to check energy
            result2 = self.make_request('GET', f'/users/{user_id}')
            if result2['success']:
                regenerated_user = result2['data']
                final_energy = regenerated_user['game_state']['energy']
                
                energy_increased = final_energy > initial_energy
                self.log_result(
                    "Energy Regeneration",
                    energy_increased,
                    f"Energy: {initial_energy} → {final_energy}"
                )
            else:
                self.log_result(
                    "Energy Regeneration",
                    False,
                    "Could not retrieve user after wait"
                )
        else:
            self.log_result(
                "Energy Regeneration Setup",
                False,
                "Could not drain energy for test"
            )
    
    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting Spark Tapper Backend API Tests")
        print(f"🔗 Testing API at: {API_BASE}")
        print("=" * 60)
        
        # Run all test suites
        self.test_api_health()
        self.test_user_creation()
        self.test_user_retrieval()
        self.test_tap_mechanics()
        self.test_level_up_mechanics()
        self.test_shop_mechanics()
        self.test_achievements()
        self.test_leaderboard()
        self.test_energy_regeneration()
        self.test_user_update_delete()
        
        # Print summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"✅ Passed: {self.test_results['passed']}")
        print(f"❌ Failed: {self.test_results['failed']}")
        print(f"📈 Success Rate: {self.test_results['passed']/(self.test_results['passed']+self.test_results['failed'])*100:.1f}%")
        
        if self.test_results['errors']:
            print("\n🔍 FAILED TESTS:")
            for error in self.test_results['errors']:
                print(f"   • {error}")
        
        print("\n🎯 Test completed!")
        return self.test_results

if __name__ == "__main__":
    tester = SparkTapperTester()
    results = tester.run_all_tests()