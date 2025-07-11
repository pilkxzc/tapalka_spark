import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const gameAPI = {
  // User management
  createUser: async (userData) => {
    const response = await axios.post(`${API}/users`, userData);
    return response.data;
  },

  getUser: async (userId) => {
    const response = await axios.get(`${API}/users/${userId}`);
    return response.data;
  },

  getUserByTelegram: async (telegramId) => {
    const response = await axios.get(`${API}/users/telegram/${telegramId}`);
    return response.data;
  },

  updateUser: async (userId, userData) => {
    const response = await axios.put(`${API}/users/${userId}`, userData);
    return response.data;
  },

  // Game actions
  tap: async (userId, tapCount = 1) => {
    const response = await axios.post(`${API}/tap`, {
      user_id: userId,
      tap_count: tapCount
    });
    return response.data;
  },

  purchaseItem: async (userId, itemId) => {
    const response = await axios.post(`${API}/purchase`, {
      user_id: userId,
      item_id: itemId
    });
    return response.data;
  },

  // Leaderboard
  getLeaderboard: async (limit = 10) => {
    const response = await axios.get(`${API}/leaderboard?limit=${limit}`);
    return response.data;
  }
};

// Local storage helpers
export const storage = {
  setUserId: (userId) => {
    localStorage.setItem('spark_tapper_user_id', userId);
  },

  getUserId: () => {
    return localStorage.getItem('spark_tapper_user_id');
  },

  removeUserId: () => {
    localStorage.removeItem('spark_tapper_user_id');
  },

  setUsername: (username) => {
    localStorage.setItem('spark_tapper_username', username);
  },

  getUsername: () => {
    return localStorage.getItem('spark_tapper_username') || 'Гравець';
  }
};

// Telegram WebApp helpers
export const telegram = {
  isWebApp: () => {
    return window.Telegram && window.Telegram.WebApp;
  },

  getUser: () => {
    if (telegram.isWebApp()) {
      return window.Telegram.WebApp.initDataUnsafe?.user;
    }
    return null;
  },

  getUserId: () => {
    const user = telegram.getUser();
    return user?.id?.toString();
  },

  getUsername: () => {
    const user = telegram.getUser();
    return user?.username || user?.first_name || 'TelegramUser';
  },

  ready: () => {
    if (telegram.isWebApp()) {
      window.Telegram.WebApp.ready();
    }
  },

  expand: () => {
    if (telegram.isWebApp()) {
      window.Telegram.WebApp.expand();
    }
  },

  hapticFeedback: (type = 'light') => {
    if (telegram.isWebApp() && window.Telegram.WebApp.HapticFeedback) {
      window.Telegram.WebApp.HapticFeedback.impactOccurred(type);
    }
  }
};