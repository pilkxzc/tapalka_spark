import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text, Sphere, Box, Environment, Float, Sparkles, OrbitControls } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './ui/button';
import { gameAPI, storage, telegram } from '../services/gameService';
import { useToast } from '../hooks/use-toast';
import { Zap, Coins, Users, Trophy, ShoppingCart, Settings, Star, Battery, Flame, Loader2 } from 'lucide-react';
import * as THREE from 'three';

// 3D Lightning Bolt Component (Emoji Style)
const SparkLightning = ({ onClick, scale = 1, glowing = false }) => {
  const meshRef = useRef();
  const sparksRef = useRef();
  const glowRef = useRef();
  
  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.z += delta * 0.2;
    }
    if (sparksRef.current) {
      sparksRef.current.rotation.y += delta * 0.15;
    }
    if (glowRef.current) {
      glowRef.current.rotation.z -= delta * 0.1;
    }
  });

  // Create lightning bolt shape (emoji style)
  const createLightningShape = () => {
    const shape = new THREE.Shape();
    
    // Start from top-left
    shape.moveTo(-0.4, 1.2);
    shape.lineTo(0.2, 1.2);   // Top right
    shape.lineTo(0.1, 0.6);   // Upper bend
    shape.lineTo(0.3, 0.6);   // Right spike
    shape.lineTo(-0.1, 0.2);  // Middle left
    shape.lineTo(0.1, 0.2);   // Middle right
    shape.lineTo(-0.2, -0.4); // Lower left
    shape.lineTo(0.0, -0.4);  // Lower middle
    shape.lineTo(-0.3, -1.2); // Bottom point
    shape.lineTo(-0.1, -0.8); // Bottom left
    shape.lineTo(-0.2, -0.8); // Bottom left edge
    shape.lineTo(0.0, -0.2);  // Back to middle
    shape.lineTo(-0.2, -0.2); // Middle left
    shape.lineTo(0.1, 0.2);   // Back up
    shape.lineTo(-0.1, 0.2);  // Left side
    shape.lineTo(-0.3, 0.8);  // Upper left
    shape.lineTo(-0.4, 1.2);  // Close shape
    
    return shape;
  };

  const lightningShape = createLightningShape();

  return (
    <group>
      <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.8}>
        {/* Outer glow */}
        <mesh
          ref={glowRef}
          scale={[scale * 1.6, scale * 1.6, scale * 0.3]}
          onClick={onClick}
          onPointerOver={() => document.body.style.cursor = 'pointer'}
          onPointerOut={() => document.body.style.cursor = 'default'}
        >
          <extrudeGeometry
            args={[lightningShape, { 
              depth: 0.1, 
              bevelEnabled: true, 
              bevelThickness: 0.03, 
              bevelSize: 0.03,
              bevelSegments: 8
            }]}
          />
          <meshStandardMaterial
            color="#FFD700"
            emissive="#FF8C00"
            emissiveIntensity={glowing ? 1.5 : 0.8}
            transparent
            opacity={0.3}
            roughness={0.1}
          />
        </mesh>
        
        {/* Main lightning bolt */}
        <mesh
          ref={meshRef}
          scale={[scale * 1.3, scale * 1.3, scale * 0.8]}
          onClick={onClick}
          onPointerOver={() => document.body.style.cursor = 'pointer'}
          onPointerOut={() => document.body.style.cursor = 'default'}
        >
          <extrudeGeometry
            args={[lightningShape, { 
              depth: 0.2, 
              bevelEnabled: true, 
              bevelThickness: 0.05, 
              bevelSize: 0.05,
              bevelSegments: 12
            }]}
          />
          <meshStandardMaterial
            color="#FFFF00"
            emissive="#FFD700"
            emissiveIntensity={glowing ? 1.2 : 0.6}
            roughness={0.1}
            metalness={0.2}
          />
        </mesh>
        
        {/* Inner bright core */}
        <mesh
          scale={[scale * 1.1, scale * 1.1, scale * 0.6]}
          onClick={onClick}
        >
          <extrudeGeometry
            args={[lightningShape, { 
              depth: 0.15, 
              bevelEnabled: true, 
              bevelThickness: 0.02, 
              bevelSize: 0.02,
              bevelSegments: 6
            }]}
          />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive="#FFFF88"
            emissiveIntensity={glowing ? 2.0 : 1.0}
            roughness={0.0}
            metalness={0.1}
          />
        </mesh>
        
        {/* Electric sparkles */}
        <Sparkles
          ref={sparksRef}
          count={glowing ? 100 : 80}
          scale={scale * 3}
          size={glowing ? 4 : 2}
          speed={glowing ? 1.2 : 0.8}
          color="#FFD700"
          opacity={glowing ? 1.0 : 0.8}
        />
        
        {/* Additional electric effects */}
        <Sparkles
          count={40}
          scale={scale * 2}
          size={1}
          speed={0.5}
          color="#FFFFFF"
          opacity={0.6}
        />
        
        {/* Pulsing energy rings */}
        {glowing && (
          <group>
            <mesh scale={scale * 2}>
              <ringGeometry args={[0.8, 1.0, 16]} />
              <meshStandardMaterial
                color="#FFD700"
                emissive="#FF8C00"
                emissiveIntensity={0.8}
                transparent
                opacity={0.4}
              />
            </mesh>
            <mesh scale={scale * 2.5}>
              <ringGeometry args={[1.0, 1.2, 16]} />
              <meshStandardMaterial
                color="#FFFF00"
                emissive="#FFD700"
                emissiveIntensity={0.6}
                transparent
                opacity={0.2}
              />
            </mesh>
          </group>
        )}
      </Float>
    </group>
  );
};

// 3D Coin Component
const FloatingCoin = ({ position, onComplete }) => {
  const meshRef = useRef();
  
  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 5;
      meshRef.current.position.y += delta * 2;
      meshRef.current.position.z += delta * 0.5;
      
      if (meshRef.current.position.y > 3) {
        onComplete();
      }
    }
  });

  return (
    <mesh ref={meshRef} position={position}>
      <cylinderGeometry args={[0.1, 0.1, 0.02, 16]} />
      <meshStandardMaterial
        color="#F59E0B"
        emissive="#D97706"
        emissiveIntensity={0.5}
        metalness={0.8}
        roughness={0.2}
      />
    </mesh>
  );
};

// 3D Background Elements
const BackgroundElements = () => {
  const groupRef = useRef();
  
  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Floating geometric shapes */}
      {[...Array(10)].map((_, i) => (
        <Float key={i} speed={1 + i * 0.2} rotationIntensity={0.3} floatIntensity={0.3}>
          <Box
            position={[
              (Math.random() - 0.5) * 20,
              (Math.random() - 0.5) * 20,
              (Math.random() - 0.5) * 20
            ]}
            scale={0.1 + Math.random() * 0.2}
          >
            <meshStandardMaterial
              color="#581C87"
              emissive="#3B0764"
              emissiveIntensity={0.2}
              transparent
              opacity={0.3}
            />
          </Box>
        </Float>
      ))}
    </group>
  );
};

// Loading component
const Loader = () => (
  <div className="flex items-center justify-center h-full">
    <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
  </div>
);

const SparkTapper3D = () => {
  const [user, setUser] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [shop, setShop] = useState([]);
  const [clickEffects, setClickEffects] = useState([]);
  const [floatingCoins, setFloatingCoins] = useState([]);
  const [autoMining, setAutoMining] = useState(false);
  const [activeTab, setActiveTab] = useState('tap');
  const [orbGlowing, setOrbGlowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const { toast } = useToast();

  // Initialize user and game data
  useEffect(() => {
    const initializeUser = async () => {
      try {
        setLoading(true);
        
        // Check if we have a stored user ID
        let currentUserId = storage.getUserId();
        
        // If no stored user, try to get from Telegram
        if (!currentUserId) {
          const telegramId = telegram.getUserId();
          const username = telegram.getUsername();
          
          if (telegramId) {
            // Try to get existing user by Telegram ID
            try {
              const existingUser = await gameAPI.getUserByTelegram(telegramId);
              currentUserId = existingUser.id;
              storage.setUserId(currentUserId);
            } catch (error) {
              // User doesn't exist, create new one
              const newUser = await gameAPI.createUser({
                telegram_id: telegramId,
                username: username
              });
              currentUserId = newUser.id;
              storage.setUserId(currentUserId);
              storage.setUsername(username);
            }
          } else {
            // No Telegram, create anonymous user
            const username = storage.getUsername();
            const newUser = await gameAPI.createUser({
              username: username
            });
            currentUserId = newUser.id;
            storage.setUserId(currentUserId);
          }
        }
        
        // Load user data
        const userData = await gameAPI.getUser(currentUserId);
        setUser(userData);
        setGameState(userData.game_state);
        setAchievements(userData.achievements);
        setShop(userData.shop_items);
        setUserId(currentUserId);
        
        // Load leaderboard
        const leaderboardData = await gameAPI.getLeaderboard();
        setLeaderboard(leaderboardData);
        
        // Initialize Telegram WebApp
        telegram.ready();
        telegram.expand();
        
      } catch (error) {
        console.error('Error initializing user:', error);
        toast({
          title: "Помилка",
          description: "Не вдалося завантажити дані гри",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    initializeUser();
  }, [toast]);

  // Auto-refresh user data every 30 seconds
  useEffect(() => {
    if (!userId) return;
    
    const interval = setInterval(async () => {
      try {
        const userData = await gameAPI.getUser(userId);
        setUser(userData);
        setGameState(userData.game_state);
      } catch (error) {
        console.error('Error refreshing user data:', error);
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [userId]);

  // Auto mining effect
  useEffect(() => {
    if (!autoMining || !gameState?.auto_mine_rate) return;
    
    const interval = setInterval(() => {
      setGameState(prev => ({
        ...prev,
        balance: prev.balance + prev.auto_mine_rate
      }));
    }, 1000);
    
    return () => clearInterval(interval);
  }, [autoMining, gameState?.auto_mine_rate]);

  // Tap handler
  const handleTap = useCallback(async () => {
    if (!userId || !gameState) return;
    
    if (gameState.energy < gameState.tap_cost) {
      toast({
        title: "Недостатньо енергії!",
        description: "Зачекайте, поки енергія відновиться",
        variant: "destructive"
      });
      return;
    }

    try {
      // Haptic feedback for Telegram
      telegram.hapticFeedback('light');
      
      const coinsEarned = gameState.coins_per_tap;
      
      // Create visual effects immediately
      const effect = {
        id: Date.now(),
        coins: coinsEarned
      };

      setClickEffects(prev => [...prev, effect]);
      
      // Create floating coins
      const coin = {
        id: Date.now(),
        position: [
          (Math.random() - 0.5) * 2,
          -1,
          (Math.random() - 0.5) * 2
        ]
      };
      
      setFloatingCoins(prev => [...prev, coin]);
      
      // Remove effect after animation
      setTimeout(() => {
        setClickEffects(prev => prev.filter(e => e.id !== effect.id));
      }, 1000);

      // Glow effect
      setOrbGlowing(true);
      setTimeout(() => setOrbGlowing(false), 300);

      // Optimistic update
      setGameState(prev => ({
        ...prev,
        balance: prev.balance + coinsEarned,
        energy: prev.energy - prev.tap_cost,
        total_taps: prev.total_taps + 1,
        experience: prev.experience + 1
      }));

      // Call API
      const result = await gameAPI.tap(userId, 1);
      
      if (result.success) {
        setUser(result.user);
        setGameState(result.user.game_state);
        setAchievements(result.user.achievements);
        
        // Show level up notification
        if (result.level_ups > 0) {
          toast({
            title: "Вітаємо! Новий рівень!",
            description: `Ви досягли рівня ${result.user.game_state.level}!`,
            variant: "default"
          });
        }
        
        // Show achievement notifications
        if (result.unlocked_achievements.length > 0) {
          result.unlocked_achievements.forEach(achievement => {
            toast({
              title: "Досягнення розблоковано!",
              description: achievement.name,
              variant: "default"
            });
          });
        }
      }
      
    } catch (error) {
      console.error('Error processing tap:', error);
      toast({
        title: "Помилка",
        description: "Не вдалося обробити тап",
        variant: "destructive"
      });
      
      // Revert optimistic update
      if (user) {
        setGameState(user.game_state);
      }
    }
  }, [userId, gameState, toast, user]);

  // Remove floating coin
  const removeCoin = useCallback((id) => {
    setFloatingCoins(prev => prev.filter(coin => coin.id !== id));
  }, []);

  // Purchase upgrade
  const purchaseUpgrade = async (item) => {
    if (!userId || !gameState) return;
    
    if (gameState.balance < item.current_price) {
      toast({
        title: "Недостатньо коштів!",
        description: `Потрібно ${item.current_price} Spark монет`,
        variant: "destructive"
      });
      return;
    }

    try {
      const result = await gameAPI.purchaseItem(userId, item.id);
      
      if (result.success) {
        setUser(result.user);
        setGameState(result.user.game_state);
        setShop(result.user.shop_items);
        
        toast({
          title: "Покращення куплено!",
          description: item.name,
          variant: "default"
        });
      }
      
    } catch (error) {
      console.error('Error purchasing item:', error);
      toast({
        title: "Помилка",
        description: "Не вдалося купити покращення",
        variant: "destructive"
      });
    }
  };

  // Loading state
  if (loading || !gameState) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-16 h-16 animate-spin text-purple-500 mx-auto mb-4" />
          <p className="text-white text-xl">Завантаження...</p>
        </div>
      </div>
    );
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'tap':
        return (
          <div className="space-y-4">
            {/* 3D Canvas */}
            <div className="relative h-96 bg-black/20 backdrop-blur-xl rounded-3xl border border-purple-500/30 shadow-2xl shadow-purple-500/20 overflow-hidden">
              <Suspense fallback={<Loader />}>
                <Canvas
                  camera={{ position: [0, 0, 5], fov: 60 }}
                  style={{ background: 'transparent' }}
                >
                  <ambientLight intensity={0.3} />
                  <directionalLight position={[10, 10, 5]} intensity={1} />
                  <pointLight position={[0, 0, 0]} intensity={1} color="#8B5CF6" />
                  
                  <SparkLightning 
                    onClick={handleTap}
                    scale={orbGlowing ? 1.2 : 1}
                    glowing={orbGlowing}
                  />
                  
                  {/* Floating coins */}
                  {floatingCoins.map(coin => (
                    <FloatingCoin
                      key={coin.id}
                      position={coin.position}
                      onComplete={() => removeCoin(coin.id)}
                    />
                  ))}
                  
                  <BackgroundElements />
                  <Environment preset="night" />
                </Canvas>
              </Suspense>
              
              {/* 2D overlay effects */}
              <div className="absolute inset-0 pointer-events-none">
                <AnimatePresence>
                  {clickEffects.map(effect => (
                    <motion.div
                      key={effect.id}
                      initial={{ opacity: 1, scale: 1, y: 0 }}
                      animate={{ opacity: 0, scale: 1.5, y: -100 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 1 }}
                      className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-4xl font-bold text-yellow-400 drop-shadow-lg"
                    >
                      +{effect.coins}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>

            {/* Tap indicator */}
            <div className="text-center">
              <div className="bg-black/40 backdrop-blur-xl rounded-3xl px-6 py-3 border border-purple-500/30 shadow-lg shadow-purple-500/20 inline-block">
                <span className="text-lg font-bold text-purple-300">+{gameState.coins_per_tap} за тап</span>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-black/40 backdrop-blur-xl rounded-3xl p-4 border border-purple-500/30 shadow-lg shadow-purple-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <Battery className="w-4 h-4 text-purple-400" />
                  <span className="text-sm text-purple-300 font-medium">Досвід</span>
                </div>
                <div className="h-2 bg-purple-900/50 rounded-full overflow-hidden mb-2">
                  <div 
                    className="h-full bg-gradient-to-r from-purple-400 to-pink-400 rounded-full transition-all duration-500"
                    style={{ width: `${(gameState.experience / gameState.experience_to_next_level) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-purple-400">{gameState.experience}/{gameState.experience_to_next_level}</p>
              </div>
              
              <div className="bg-black/40 backdrop-blur-xl rounded-3xl p-4 border border-purple-500/30 shadow-lg shadow-purple-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <Flame className="w-4 h-4 text-orange-400" />
                  <span className="text-sm text-purple-300 font-medium">Всього тапів</span>
                </div>
                <p className="text-xl font-bold text-white">{gameState.total_taps.toLocaleString()}</p>
              </div>
            </div>

            {/* Auto Mining */}
            {gameState.auto_mine_rate > 0 && (
              <div className="bg-black/40 backdrop-blur-xl rounded-3xl p-4 border border-purple-500/30 shadow-lg shadow-purple-500/20">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-white">Автоматичний майнинг</h3>
                    <p className="text-xs text-purple-400">+{gameState.auto_mine_rate} монет/сек</p>
                  </div>
                  <Button
                    className={`rounded-2xl px-4 py-2 font-medium transition-all duration-300 ${
                      autoMining 
                        ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-500/30' 
                        : 'bg-black/40 hover:bg-black/60 text-purple-300 border border-purple-500/30'
                    }`}
                    onClick={() => setAutoMining(!autoMining)}
                  >
                    {autoMining ? "Вимкнути" : "Увімкнути"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        );

      case 'shop':
        return (
          <div className="space-y-4">
            {shop.map(item => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-black/40 backdrop-blur-xl rounded-3xl p-4 border border-purple-500/30 shadow-lg shadow-purple-500/20"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-bold text-white">{item.name}</h3>
                    <p className="text-sm text-purple-300 mb-2">{item.description}</p>
                    <div className="bg-purple-600/20 rounded-full px-3 py-1 inline-block">
                      <span className="text-xs font-medium text-purple-300">Рівень {item.level}</span>
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <div className="flex items-center gap-2 text-yellow-400 mb-3">
                      <Coins className="w-4 h-4" />
                      <span className="font-bold">{item.current_price.toLocaleString()}</span>
                    </div>
                    <Button
                      className={`rounded-2xl px-4 py-2 font-medium transition-all duration-300 ${
                        gameState.balance >= item.current_price
                          ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-500/30'
                          : 'bg-gray-600/30 text-gray-500 cursor-not-allowed'
                      }`}
                      disabled={gameState.balance < item.current_price}
                      onClick={() => purchaseUpgrade(item)}
                    >
                      Купити
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        );

      case 'achievements':
        return (
          <div className="space-y-4">
            {achievements.map(achievement => (
              <motion.div
                key={achievement.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-black/40 backdrop-blur-xl rounded-3xl p-4 border border-purple-500/30 shadow-lg shadow-purple-500/20"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${
                    achievement.unlocked ? 'bg-gradient-to-r from-yellow-400 to-orange-500 shadow-yellow-500/30' : 'bg-gray-600/30 shadow-gray-500/20'
                  }`}>
                    <Star className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-white">{achievement.name}</h3>
                    <p className="text-sm text-purple-300 mb-1">{achievement.description}</p>
                    {achievement.unlocked && (
                      <div className="bg-green-600/20 rounded-full px-3 py-1 inline-block">
                        <span className="text-xs font-medium text-green-400">Розблоковано!</span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        );

      case 'leaderboard':
        return (
          <div className="space-y-3">
            {leaderboard.map((player, index) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-black/40 backdrop-blur-xl rounded-3xl p-4 border border-purple-500/30 shadow-lg shadow-purple-500/20"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-white shadow-lg ${
                      index === 0 ? 'bg-gradient-to-r from-yellow-400 to-orange-500 shadow-yellow-500/30' : 
                      index === 1 ? 'bg-gradient-to-r from-gray-300 to-gray-500 shadow-gray-500/30' : 
                      index === 2 ? 'bg-gradient-to-r from-orange-400 to-red-500 shadow-orange-500/30' : 
                      'bg-gradient-to-r from-purple-400 to-indigo-500 shadow-purple-500/30'
                    }`}>
                      {index + 1}
                    </div>
                    <div>
                      <h3 className="font-bold text-white">{player.name}</h3>
                      <p className="text-sm text-purple-300">Рівень {player.level}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-2 text-yellow-400">
                      <Coins className="w-4 h-4" />
                      <span className="font-bold">{player.balance.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        );

      case 'settings':
        return (
          <div className="bg-black/40 backdrop-blur-xl rounded-3xl p-6 border border-purple-500/30 shadow-lg shadow-purple-500/20">
            <h3 className="text-xl font-bold text-white mb-4">Налаштування</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-white font-medium">Звукові ефекти</span>
                <Button className="bg-black/40 hover:bg-black/60 text-purple-300 border border-purple-500/30 rounded-2xl px-4 py-2">
                  Увімкнути
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white font-medium">Вібрація</span>
                <Button className="bg-black/40 hover:bg-black/60 text-purple-300 border border-purple-500/30 rounded-2xl px-4 py-2">
                  Увімкнути
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white font-medium">Сповіщення</span>
                <Button className="bg-black/40 hover:bg-black/60 text-purple-300 border border-purple-500/30 rounded-2xl px-4 py-2">
                  Увімкнути
                </Button>
              </div>
              <div className="pt-4 border-t border-purple-500/30">
                <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-2xl py-3 font-medium shadow-lg shadow-purple-500/30">
                  Поділитися з друзями
                </Button>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden relative">
      {/* Animated gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-black to-indigo-900/20" />
      <div className="absolute top-0 left-0 w-full h-full">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>
      
      <div className="relative z-10 container mx-auto px-4 py-6 max-w-sm">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/30">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-purple-200 to-indigo-200 bg-clip-text text-transparent">
                Spark Tapper
              </h1>
              <p className="text-xs text-purple-400">Рівень {gameState.level}</p>
            </div>
          </div>
          <div className="bg-black/40 backdrop-blur-xl rounded-2xl px-3 py-2 border border-purple-500/30 shadow-lg shadow-purple-500/20">
            <div className="flex items-center gap-2 text-yellow-400">
              <Coins className="w-4 h-4" />
              <span className="font-bold">{gameState.balance.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Energy Bar */}
        <div className="bg-black/40 backdrop-blur-xl rounded-3xl p-4 mb-6 border border-purple-500/30 shadow-lg shadow-purple-500/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-purple-300 font-medium">Енергія</span>
            <span className="text-sm text-white font-bold">{gameState.energy}/{gameState.max_energy}</span>
          </div>
          <div className="h-3 bg-purple-900/50 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-400 to-pink-400 rounded-full transition-all duration-500 shadow-lg shadow-purple-400/30"
              style={{ width: `${(gameState.energy / gameState.max_energy) * 100}%` }}
            />
          </div>
        </div>

        {/* Mobile-optimized Tabs */}
        <div className="grid grid-cols-5 gap-1 bg-black/40 backdrop-blur-xl rounded-3xl p-1 border border-purple-500/30 shadow-lg shadow-purple-500/20 mb-6">
          {[
            { id: 'tap', icon: Zap, label: 'Тап' },
            { id: 'shop', icon: ShoppingCart, label: 'Магазин' },
            { id: 'achievements', icon: Trophy, label: 'Досягнення' },
            { id: 'leaderboard', icon: Users, label: 'Рейтинг' },
            { id: 'settings', icon: Settings, label: 'Налаштування' }
          ].map(tab => {
            const IconComponent = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center gap-1 p-2 rounded-2xl transition-all duration-300 ${
                  activeTab === tab.id
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/40'
                    : 'text-purple-300 hover:bg-purple-600/20'
                }`}
              >
                <IconComponent className="w-4 h-4" />
                <span className="text-xs font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="min-h-[400px]">
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
};

export default SparkTapper3D;