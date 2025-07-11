export const mockGameData = {
  gameState: {
    balance: 1250,
    energy: 80,
    maxEnergy: 100,
    level: 3,
    experience: 45,
    experienceToNextLevel: 100,
    coinsPerTap: 5,
    tapCost: 1,
    totalTaps: 847,
    autoMineRate: 2
  },
  
  achievements: [
    {
      id: 1,
      name: "Перший тап",
      description: "Зробити перший тап",
      unlocked: true,
      reward: 50
    },
    {
      id: 2,
      name: "Сотня тапів",
      description: "Зробити 100 тапів",
      unlocked: true,
      reward: 100
    },
    {
      id: 3,
      name: "Тисяча тапів",
      description: "Зробити 1000 тапів",
      unlocked: false,
      reward: 500
    },
    {
      id: 4,
      name: "Мільйонер",
      description: "Накопичити 1,000,000 монет",
      unlocked: false,
      reward: 1000
    },
    {
      id: 5,
      name: "Спринтер",
      description: "Зробити 50 тапів за 10 секунд",
      unlocked: false,
      reward: 200
    }
  ],
  
  leaderboard: [
    {
      id: 1,
      name: "Олександр",
      level: 15,
      balance: 125000,
      totalTaps: 15420
    },
    {
      id: 2,
      name: "Марія",
      level: 12,
      balance: 89500,
      totalTaps: 12350
    },
    {
      id: 3,
      name: "Іван",
      level: 10,
      balance: 67200,
      totalTaps: 9870
    },
    {
      id: 4,
      name: "Катерина",
      level: 8,
      balance: 45600,
      totalTaps: 7540
    },
    {
      id: 5,
      name: "Дмитро",
      level: 6,
      balance: 32100,
      totalTaps: 5280
    },
    {
      id: 6,
      name: "Вы",
      level: 3,
      balance: 1250,
      totalTaps: 847
    }
  ],
  
  shop: [
    {
      id: 1,
      name: "Потужний палець",
      description: "Збільшує монети за тап на +2",
      price: 100,
      level: 1,
      coinsPerTapBonus: 2,
      energyBonus: 0,
      autoMineBonus: 0
    },
    {
      id: 2,
      name: "Енергетичний бустер",
      description: "Збільшує максимальну енергію на +20",
      price: 500,
      level: 1,
      coinsPerTapBonus: 0,
      energyBonus: 20,
      autoMineBonus: 0
    },
    {
      id: 3,
      name: "Автоматичний майнер",
      description: "Збільшує пасивний дохід на +1/сек",
      price: 1000,
      level: 1,
      coinsPerTapBonus: 0,
      energyBonus: 0,
      autoMineBonus: 1
    },
    {
      id: 4,
      name: "Турбо тап",
      description: "Збільшує монети за тап на +5",
      price: 2500,
      level: 1,
      coinsPerTapBonus: 5,
      energyBonus: 0,
      autoMineBonus: 0
    },
    {
      id: 5,
      name: "Мега батарея",
      description: "Збільшує максимальну енергію на +50",
      price: 5000,
      level: 1,
      coinsPerTapBonus: 0,
      energyBonus: 50,
      autoMineBonus: 0
    }
  ]
};