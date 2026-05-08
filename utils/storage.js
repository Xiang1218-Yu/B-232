// utils/storage.js

const USERS_KEY = 'users'; // Array of User objects
const TASKS_KEY = 'tasks'; // Array of Task objects

const Storage = {
  // --- User Ops ---
  getUsers: () => {
    return wx.getStorageSync(USERS_KEY) || [];
  },

  saveUser: (user) => {
    const users = Storage.getUsers();
    // Check duplicate
    if (users.find(u => u.username === user.username)) {
      throw new Error('Username already exists');
    }
    users.push(user);
    wx.setStorageSync(USERS_KEY, users);
    return user;
  },

  login: (username, password) => {
    const users = Storage.getUsers();
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      wx.setStorageSync('currentUser', user);
      return user;
    }
    return null;
  },

  getCurrentUser: () => {
    return wx.getStorageSync('currentUser');
  },

  logout: () => {
    wx.removeStorageSync('currentUser');
  },

  // --- Task Ops ---
  getTasks: (userId) => {
    const allTasks = wx.getStorageSync(TASKS_KEY) || [];
    return allTasks.filter(t => t.userId === userId);
  },

  addTask: (task) => {
    const allTasks = wx.getStorageSync(TASKS_KEY) || [];
    // Basic ID generation
    task.id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    task.createdAt = Date.now();
    allTasks.push(task);
    wx.setStorageSync(TASKS_KEY, allTasks);
    return task;
  },

  updateTask: (updatedTask) => {
    const allTasks = wx.getStorageSync(TASKS_KEY) || [];
    const index = allTasks.findIndex(t => t.id === updatedTask.id);
    if (index > -1) {
      allTasks[index] = { ...allTasks[index], ...updatedTask };
      wx.setStorageSync(TASKS_KEY, allTasks);
      return true;
    }
    return false;
  },

  deleteTask: (taskId) => {
    let allTasks = wx.getStorageSync(TASKS_KEY) || [];
    const initialLen = allTasks.length;
    allTasks = allTasks.filter(t => t.id !== taskId);
    if (allTasks.length !== initialLen) {
      wx.setStorageSync(TASKS_KEY, allTasks);
      return true;
    }
    return false;
  },

  // --- Backup/Restore ---
  exportData: () => {
    const data = {
      users: wx.getStorageSync(USERS_KEY),
      tasks: wx.getStorageSync(TASKS_KEY)
    };
    return JSON.stringify(data);
  },

  importData: (jsonStr) => {
    try {
      const data = JSON.parse(jsonStr);
      if (data.users && data.tasks) {
        wx.setStorageSync(USERS_KEY, data.users);
        wx.setStorageSync(TASKS_KEY, data.tasks);
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }
};

module.exports = Storage;
