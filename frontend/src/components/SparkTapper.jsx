import React, { useState, useEffect, useCallback } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { mockGameData } from '../data/mockGameData';
import { useToast } from '../hooks/use-toast';
import { Zap, Coins, Users, Trophy, ShoppingCart, Settings, Star } from 'lucide-react';

const SparkTapper = () => {
  const [gameState, setGameState] = useState(mockGameData.gameState);
  const [achievements, setAchievements] = useState(mockGameData.achievements);
  const [leaderboard, setLeaderboard] = useState(mockGameData.leaderboard);
  const [shop, setShop] = useState(mockGameData.shop);
  const [clickEffects, setClickEffects] = useState([]);
  const [autoMining, setAutoMining] = useState(false);
  const [activeTab, setActiveTab] = useState('tap');
  const { toast } = useToast();

  // Energy regeneration
  useEffect(() => {
    const energyInterval = setInterval(() => {
      setGameState(prev => ({
        ...prev,
        energy: Math.min(prev.maxEnergy, prev.energy + 1)
      }));
    }, 2000);

    return () => clearInterval(energyInterval);
  }, []);

  // Auto mining
  useEffect(() => {
    if (autoMining && gameState.autoMineRate > 0) {
      const autoMineInterval = setInterval(() => {
        setGameState(prev => ({
          ...prev,
          balance: prev.balance + prev.autoMineRate
        }));
      }, 1000);

      return () => clearInterval(autoMineInterval);
    }
  }, [autoMining, gameState.autoMineRate]);

  // Tap handler
  const handleTap = useCallback((event) => {
    if (gameState.energy < gameState.tapCost) {
      toast({
        title: "Недостатньо енергії!",
        description: "Зачекайте, поки енергія відновиться",
        variant: "destructive"
      });
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const coinsEarned = gameState.coinsPerTap;
    
    // Create click effect
    const effect = {
      id: Date.now(),
      x: x,
      y: y,
      coins: coinsEarned
    };

    setClickEffects(prev => [...prev, effect]);
    
    // Remove effect after animation
    setTimeout(() => {
      setClickEffects(prev => prev.filter(e => e.id !== effect.id));
    }, 1000);

    // Update game state
    setGameState(prev => ({
      ...prev,
      balance: prev.balance + coinsEarned,
      energy: prev.energy - prev.tapCost,
      totalTaps: prev.totalTaps + 1,
      experience: prev.experience + 1
    }));

    // Check for level up
    if (gameState.experience + 1 >= gameState.experienceToNextLevel) {
      setGameState(prev => ({
        ...prev,
        level: prev.level + 1,
        experience: 0,
        experienceToNextLevel: prev.experienceToNextLevel + 100,
        coinsPerTap: prev.coinsPerTap + 1
      }));
      
      toast({
        title: "Вітаємо! Новий рівень!",
        description: `Ви досягли рівня ${gameState.level + 1}! Тепер +${gameState.coinsPerTap + 1} монет за тап!`,
        variant: "default"
      });
    }
  }, [gameState, toast]);

  // Purchase upgrade
  const purchaseUpgrade = (upgrade) => {
    if (gameState.balance < upgrade.price) {
      toast({
        title: "Недостатньо коштів!",
        description: `Потрібно ${upgrade.price} Spark монет`,
        variant: "destructive"
      });
      return;
    }

    setGameState(prev => ({
      ...prev,
      balance: prev.balance - upgrade.price,
      coinsPerTap: prev.coinsPerTap + upgrade.coinsPerTapBonus,
      maxEnergy: prev.maxEnergy + upgrade.energyBonus,
      autoMineRate: prev.autoMineRate + upgrade.autoMineBonus
    }));

    // Update shop item
    setShop(prev => 
      prev.map(item => 
        item.id === upgrade.id 
          ? { ...item, price: Math.floor(item.price * 1.5), level: item.level + 1 }
          : item
      )
    );

    toast({
      title: "Покращення куплено!",
      description: upgrade.name,
      variant: "default"
    });
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'tap':
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <div className="relative">
                <div 
                  className="w-80 h-80 mx-auto bg-gradient-to-br from-purple-400 via-indigo-500 to-violet-600 rounded-full flex items-center justify-center cursor-pointer transform transition-all duration-300 hover:scale-105 active:scale-95 shadow-2xl shadow-purple-500/50"
                  onClick={handleTap}
                >
                  <div className="w-64 h-64 bg-white/20 backdrop-blur-xl rounded-full flex items-center justify-center border border-white/30 shadow-inner">
                    <Zap className="w-28 h-28 text-white drop-shadow-2xl" />
                  </div>
                </div>
                
                {/* Click Effects */}
                {clickEffects.map(effect => (
                  <div
                    key={effect.id}
                    className="absolute text-3xl font-bold text-yellow-300 pointer-events-none"
                    style={{
                      left: effect.x,
                      top: effect.y,
                      animation: 'floatUp 1s ease-out forwards'
                    }}
                  >
                    +{effect.coins}
                  </div>
                ))}
              </div>
              
              <div className="mt-6">
                <div className="bg-white/10 backdrop-blur-xl rounded-3xl px-6 py-3 border border-white/20 shadow-lg shadow-purple-500/20 inline-block">
                  <span className="text-lg font-bold text-purple-200">+{gameState.coinsPerTap} за тап</span>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-lg shadow-purple-500/20">
                <h3 className="text-sm text-purple-200/80 mb-3 font-medium">Досвід</h3>
                <div className="h-3 bg-purple-900/50 rounded-full overflow-hidden mb-2">
                  <div 
                    className="h-full bg-gradient-to-r from-purple-400 to-indigo-400 rounded-full transition-all duration-300"
                    style={{ width: `${(gameState.experience / gameState.experienceToNextLevel) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-purple-200/60">{gameState.experience}/{gameState.experienceToNextLevel}</p>
              </div>
              
              <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-lg shadow-purple-500/20">
                <h3 className="text-sm text-purple-200/80 mb-3 font-medium">Всього тапів</h3>
                <p className="text-2xl font-bold text-white">{gameState.totalTaps.toLocaleString()}</p>
              </div>
            </div>

            {/* Auto Mining Toggle */}
            {gameState.autoMineRate > 0 && (
              <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-lg shadow-purple-500/20">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-white">Автоматичний майнинг</h3>
                    <p className="text-xs text-purple-200/60">+{gameState.autoMineRate} монет/сек</p>
                  </div>
                  <Button
                    className={`rounded-2xl px-6 py-2 font-medium transition-all duration-300 ${
                      autoMining 
                        ? 'bg-purple-500 hover:bg-purple-600 text-white shadow-lg shadow-purple-500/30' 
                        : 'bg-white/20 hover:bg-white/30 text-purple-200 border border-white/30'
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
          <div className="space-y-6">
            {shop.map(item => (
              <div key={item.id} className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-lg shadow-purple-500/20">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-bold text-white text-lg">{item.name}</h3>
                    <p className="text-sm text-purple-200/80 mb-3">{item.description}</p>
                    <div className="bg-purple-500/20 rounded-full px-3 py-1 inline-block">
                      <span className="text-xs font-medium text-purple-200">Рівень {item.level}</span>
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <div className="flex items-center gap-2 text-yellow-300 mb-4">
                      <Coins className="w-5 h-5" />
                      <span className="font-bold text-lg">{item.price.toLocaleString()}</span>
                    </div>
                    <Button
                      className={`rounded-2xl px-6 py-2 font-medium transition-all duration-300 ${
                        gameState.balance >= item.price
                          ? 'bg-purple-500 hover:bg-purple-600 text-white shadow-lg shadow-purple-500/30'
                          : 'bg-gray-600/50 text-gray-400 cursor-not-allowed'
                      }`}
                      disabled={gameState.balance < item.price}
                      onClick={() => purchaseUpgrade(item)}
                    >
                      Купити
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        );

      case 'achievements':
        return (
          <div className="space-y-6">
            {achievements.map(achievement => (
              <div key={achievement.id} className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-lg shadow-purple-500/20">
                <div className="flex items-center gap-6">
                  <div className={`w-16 h-16 rounded-3xl flex items-center justify-center shadow-lg ${
                    achievement.unlocked ? 'bg-gradient-to-r from-yellow-400 to-orange-500 shadow-yellow-500/30' : 'bg-gray-600/50 shadow-gray-500/20'
                  }`}>
                    <Star className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-white text-lg">{achievement.name}</h3>
                    <p className="text-sm text-purple-200/80 mb-2">{achievement.description}</p>
                    {achievement.unlocked && (
                      <div className="bg-green-500/20 rounded-full px-3 py-1 inline-block">
                        <span className="text-xs font-medium text-green-300">Розблоковано!</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        );

      case 'leaderboard':
        return (
          <div className="space-y-4">
            {leaderboard.map((player, index) => (
              <div key={player.id} className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-lg shadow-purple-500/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-white shadow-lg ${
                      index === 0 ? 'bg-gradient-to-r from-yellow-400 to-orange-500 shadow-yellow-500/30' : 
                      index === 1 ? 'bg-gradient-to-r from-gray-300 to-gray-500 shadow-gray-500/30' : 
                      index === 2 ? 'bg-gradient-to-r from-orange-400 to-red-500 shadow-orange-500/30' : 
                      'bg-gradient-to-r from-purple-400 to-indigo-500 shadow-purple-500/30'
                    }`}>
                      {index + 1}
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-lg">{player.name}</h3>
                      <p className="text-sm text-purple-200/80">Рівень {player.level}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-2 text-yellow-300">
                      <Coins className="w-5 h-5" />
                      <span className="font-bold text-lg">{player.balance.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        );

      case 'settings':
        return (
          <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 shadow-lg shadow-purple-500/20">
            <h3 className="text-xl font-bold text-white mb-6">Налаштування</h3>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-white font-medium">Звукові ефекти</span>
                <Button className="bg-white/20 hover:bg-white/30 text-purple-200 border border-white/30 rounded-2xl px-4 py-2">
                  Увімкнути
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white font-medium">Вібрація</span>
                <Button className="bg-white/20 hover:bg-white/30 text-purple-200 border border-white/30 rounded-2xl px-4 py-2">
                  Увімкнути
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white font-medium">Сповіщення</span>
                <Button className="bg-white/20 hover:bg-white/30 text-purple-200 border border-white/30 rounded-2xl px-4 py-2">
                  Увімкнути
                </Button>
              </div>
              <div className="pt-6 border-t border-white/20">
                <Button className="w-full bg-purple-500 hover:bg-purple-600 text-white rounded-2xl py-3 font-medium shadow-lg shadow-purple-500/30">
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
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-violet-900 text-white overflow-hidden">
      {/* Glassmorphism background effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 via-transparent to-indigo-500/20" />
      <div className="absolute top-0 left-0 w-96 h-96 bg-purple-500/30 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-500/30 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
      
      <div className="relative container mx-auto px-6 py-8 max-w-md">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-400 to-indigo-400 rounded-3xl flex items-center justify-center shadow-2xl shadow-purple-500/25">
              <Zap className="w-8 h-8 text-white drop-shadow-lg" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-200 to-indigo-200 bg-clip-text text-transparent">
                Spark Tapper
              </h1>
              <p className="text-sm text-purple-200/80">Рівень {gameState.level}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xl rounded-2xl px-4 py-2 border border-white/20">
              <Coins className="w-6 h-6 text-yellow-300" />
              <span className="text-2xl font-bold text-yellow-300">{gameState.balance.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Energy Bar */}
        <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 mb-8 border border-white/20 shadow-2xl shadow-purple-500/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-purple-200/80 font-medium">Енергія</span>
            <span className="text-sm text-white font-bold">{gameState.energy}/{gameState.maxEnergy}</span>
          </div>
          <div className="h-4 bg-purple-900/50 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-400 to-indigo-400 rounded-full transition-all duration-300 shadow-lg shadow-purple-400/30"
              style={{ width: `${(gameState.energy / gameState.maxEnergy) * 100}%` }}
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="w-full">
          <div className="grid w-full grid-cols-5 bg-white/10 backdrop-blur-xl rounded-3xl p-2 border border-white/20 shadow-2xl shadow-purple-500/10 mb-8">
            <button 
              onClick={() => setActiveTab('tap')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl transition-all duration-300 ${
                activeTab === 'tap' 
                  ? 'bg-purple-500/80 text-white shadow-lg shadow-purple-500/30' 
                  : 'text-purple-200 hover:bg-white/10'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span className="text-sm font-medium">Тап</span>
            </button>
            <button 
              onClick={() => setActiveTab('shop')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl transition-all duration-300 ${
                activeTab === 'shop' 
                  ? 'bg-purple-500/80 text-white shadow-lg shadow-purple-500/30' 
                  : 'text-purple-200 hover:bg-white/10'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="text-sm font-medium">Магазин</span>
            </button>
            <button 
              onClick={() => setActiveTab('achievements')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl transition-all duration-300 ${
                activeTab === 'achievements' 
                  ? 'bg-purple-500/80 text-white shadow-lg shadow-purple-500/30' 
                  : 'text-purple-200 hover:bg-white/10'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span className="text-sm font-medium">Досягнення</span>
            </button>
            <button 
              onClick={() => setActiveTab('leaderboard')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl transition-all duration-300 ${
                activeTab === 'leaderboard' 
                  ? 'bg-purple-500/80 text-white shadow-lg shadow-purple-500/30' 
                  : 'text-purple-200 hover:bg-white/10'
              }`}
            >
              <Users className="w-4 h-4" />
              <span className="text-sm font-medium">Рейтинг</span>
            </button>
            <button 
              onClick={() => setActiveTab('settings')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl transition-all duration-300 ${
                activeTab === 'settings' 
                  ? 'bg-purple-500/80 text-white shadow-lg shadow-purple-500/30' 
                  : 'text-purple-200 hover:bg-white/10'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span className="text-sm font-medium">Налаштування</span>
            </button>
          </div>

          {/* Tab Content */}
          <div className="min-h-[500px]">
            {renderTabContent()}
          </div>
        </div>
      </div>

      {/* Custom CSS for animations */}
      <style jsx>{`
        @keyframes floatUp {
          0% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          50% {
            opacity: 1;
            transform: translateY(-50px) scale(1.1);
          }
          100% {
            opacity: 0;
            transform: translateY(-100px) scale(0.8);
          }
        }
      `}</style>
    </div>
  );
};

export default SparkTapper;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-violet-900 text-white overflow-hidden">
      {/* Glassmorphism background effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 via-transparent to-indigo-500/20" />
      <div className="absolute top-0 left-0 w-96 h-96 bg-purple-500/30 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-500/30 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
      
      <div className="relative container mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-400 to-indigo-400 rounded-3xl flex items-center justify-center shadow-2xl shadow-purple-500/25">
              <Zap className="w-8 h-8 text-white drop-shadow-lg" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-200 to-indigo-200 bg-clip-text text-transparent">
                Spark Tapper
              </h1>
              <p className="text-sm text-purple-200/80">Рівень {gameState.level}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xl rounded-2xl px-4 py-2 border border-white/20">
              <Coins className="w-6 h-6 text-yellow-300" />
              <span className="text-2xl font-bold text-yellow-300">{gameState.balance.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Energy Bar */}
        <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 mb-8 border border-white/20 shadow-2xl shadow-purple-500/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-purple-200/80 font-medium">Енергія</span>
            <span className="text-sm text-white font-bold">{gameState.energy}/{gameState.maxEnergy}</span>
          </div>
          <div className="h-4 bg-purple-900/50 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-400 to-indigo-400 rounded-full transition-all duration-300 shadow-lg shadow-purple-400/30"
              style={{ width: `${(gameState.energy / gameState.maxEnergy) * 100}%` }}
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="w-full">
          <div className="grid w-full grid-cols-5 bg-white/10 backdrop-blur-xl rounded-3xl p-2 border border-white/20 shadow-2xl shadow-purple-500/10 mb-8">
            <button 
              onClick={() => setActiveTab('tap')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl transition-all duration-300 ${
                activeTab === 'tap' 
                  ? 'bg-purple-500/80 text-white shadow-lg shadow-purple-500/30' 
                  : 'text-purple-200 hover:bg-white/10'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span className="text-sm font-medium">Тап</span>
            </button>
            <button 
              onClick={() => setActiveTab('shop')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl transition-all duration-300 ${
                activeTab === 'shop' 
                  ? 'bg-purple-500/80 text-white shadow-lg shadow-purple-500/30' 
                  : 'text-purple-200 hover:bg-white/10'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="text-sm font-medium">Магазин</span>
            </button>
            <button 
              onClick={() => setActiveTab('achievements')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl transition-all duration-300 ${
                activeTab === 'achievements' 
                  ? 'bg-purple-500/80 text-white shadow-lg shadow-purple-500/30' 
                  : 'text-purple-200 hover:bg-white/10'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span className="text-sm font-medium">Досягнення</span>
            </button>
            <button 
              onClick={() => setActiveTab('leaderboard')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl transition-all duration-300 ${
                activeTab === 'leaderboard' 
                  ? 'bg-purple-500/80 text-white shadow-lg shadow-purple-500/30' 
                  : 'text-purple-200 hover:bg-white/10'
              }`}
            >
              <Users className="w-4 h-4" />
              <span className="text-sm font-medium">Рейтинг</span>
            </button>
            <button 
              onClick={() => setActiveTab('settings')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl transition-all duration-300 ${
                activeTab === 'settings' 
                  ? 'bg-purple-500/80 text-white shadow-lg shadow-purple-500/30' 
                  : 'text-purple-200 hover:bg-white/10'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span className="text-sm font-medium">Налаштування</span>
            </button>
          </div>

          {/* Tap Tab */}
          <TabsContent value="tap" className="mt-6">
            <div className="text-center mb-6">
              <div className="relative">
                <div 
                  className="w-64 h-64 mx-auto bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 rounded-full flex items-center justify-center cursor-pointer transform transition-all duration-150 hover:scale-105 active:scale-95 shadow-2xl"
                  onClick={handleTap}
                >
                  <div className="w-48 h-48 bg-gradient-to-br from-white/20 to-transparent rounded-full flex items-center justify-center">
                    <Zap className="w-24 h-24 text-white drop-shadow-lg" />
                  </div>
                </div>
                
                {/* Click Effects */}
                {clickEffects.map(effect => (
                  <div
                    key={effect.id}
                    className="absolute text-2xl font-bold text-yellow-400 pointer-events-none animate-bounce"
                    style={{
                      left: effect.x,
                      top: effect.y,
                      animation: 'floatUp 1s ease-out forwards'
                    }}
                  >
                    +{effect.coins}
                  </div>
                ))}
              </div>
              
              <div className="mt-4">
                <Badge variant="secondary" className="text-lg px-4 py-2">
                  +{gameState.coinsPerTap} за тап
                </Badge>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4">
              <Card className="bg-black/20 backdrop-blur-sm border-white/10 p-4">
                <h3 className="text-sm text-gray-300 mb-2">Досвід</h3>
                <Progress value={(gameState.experience / gameState.experienceToNextLevel) * 100} className="mb-2" />
                <p className="text-xs text-gray-400">{gameState.experience}/{gameState.experienceToNextLevel}</p>
              </Card>
              
              <Card className="bg-black/20 backdrop-blur-sm border-white/10 p-4">
                <h3 className="text-sm text-gray-300 mb-2">Всього тапів</h3>
                <p className="text-2xl font-bold">{gameState.totalTaps.toLocaleString()}</p>
              </Card>
            </div>

            {/* Auto Mining Toggle */}
            {gameState.autoMineRate > 0 && (
              <Card className="bg-black/20 backdrop-blur-sm border-white/10 p-4 mt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium">Автоматичний майнинг</h3>
                    <p className="text-xs text-gray-400">+{gameState.autoMineRate} монет/сек</p>
                  </div>
                  <Button
                    variant={autoMining ? "default" : "outline"}
                    size="sm"
                    onClick={() => setAutoMining(!autoMining)}
                  >
                    {autoMining ? "Вимкнути" : "Увімкнути"}
                  </Button>
                </div>
              </Card>
            )}
          </TabsContent>

          {/* Shop Tab */}
          <TabsContent value="shop" className="mt-6">
            <div className="grid gap-4">
              {shop.map(item => (
                <Card key={item.id} className="bg-black/20 backdrop-blur-sm border-white/10 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold">{item.name}</h3>
                      <p className="text-sm text-gray-300 mb-2">{item.description}</p>
                      <Badge variant="outline">Рівень {item.level}</Badge>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-2 text-yellow-400 mb-2">
                        <Coins className="w-4 h-4" />
                        <span className="font-bold">{item.price.toLocaleString()}</span>
                      </div>
                      <Button
                        size="sm"
                        disabled={gameState.balance < item.price}
                        onClick={() => purchaseUpgrade(item)}
                      >
                        Купити
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Achievements Tab */}
          <TabsContent value="achievements" className="mt-6">
            <div className="grid gap-4">
              {achievements.map(achievement => (
                <Card key={achievement.id} className="bg-black/20 backdrop-blur-sm border-white/10 p-4">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      achievement.unlocked ? 'bg-yellow-500' : 'bg-gray-600'
                    }`}>
                      <Star className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold">{achievement.name}</h3>
                      <p className="text-sm text-gray-300">{achievement.description}</p>
                      {achievement.unlocked && (
                        <Badge variant="secondary" className="mt-2">
                          Розблоковано!
                        </Badge>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Leaderboard Tab */}
          <TabsContent value="leaderboard" className="mt-6">
            <div className="space-y-4">
              {leaderboard.map((player, index) => (
                <Card key={player.id} className="bg-black/20 backdrop-blur-sm border-white/10 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                        index === 0 ? 'bg-yellow-500' : 
                        index === 1 ? 'bg-gray-400' : 
                        index === 2 ? 'bg-orange-600' : 'bg-gray-600'
                      }`}>
                        {index + 1}
                      </div>
                      <div>
                        <h3 className="font-bold">{player.name}</h3>
                        <p className="text-sm text-gray-300">Рівень {player.level}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-2 text-yellow-400">
                        <Coins className="w-4 h-4" />
                        <span className="font-bold">{player.balance.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="mt-6">
            <Card className="bg-black/20 backdrop-blur-sm border-white/10 p-6">
              <h3 className="text-lg font-bold mb-4">Налаштування</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span>Звукові ефекти</span>
                  <Button variant="outline" size="sm">Увімкнути</Button>
                </div>
                <div className="flex items-center justify-between">
                  <span>Вібрація</span>
                  <Button variant="outline" size="sm">Увімкнути</Button>
                </div>
                <div className="flex items-center justify-between">
                  <span>Сповіщення</span>
                  <Button variant="outline" size="sm">Увімкнути</Button>
                </div>
                <div className="pt-4 border-t border-white/10">
                  <Button variant="secondary" className="w-full">
                    Поділитися з друзями
                  </Button>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Custom CSS for animations */}
      <style jsx>{`
        @keyframes floatUp {
          0% {
            opacity: 1;
            transform: translateY(0);
          }
          100% {
            opacity: 0;
            transform: translateY(-100px);
          }
        }
      `}</style>
    </div>
  );
};

export default SparkTapper;