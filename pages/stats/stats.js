// pages/stats/stats.js
const Storage = require('../../utils/storage');
const app = getApp();

Page({
  data: {
    total: 0,
    completed: 0,
    pending: 0,
    completionRate: 0,
    typeStats: [],
    themeClass: ''
  },
  
  onShow() {
    this.setData({
      themeClass: app.globalData.isEyeProtect ? 'theme-eye-protect' : ''
    });
    this.calculateStats();
  },

  calculateStats() {
    const user = app.globalData.userInfo;
    if (!user) return;
    
    const tasks = Storage.getTasks(user.id);
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 1).length;
    const pending = total - completed;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    // Stats by Type
    const types = ['Work', 'Study', 'Life', 'Other'];
    const typeStats = types.map(type => {
      const tTasks = tasks.filter(t => t.type === type);
      const tTotal = tTasks.length;
      const tDone = tTasks.filter(t => t.status === 1).length;
      const percent = tTotal > 0 ? Math.round((tDone / tTotal) * 100) : 0;
      return {
        type,
        total: tTotal,
        count: tDone,
        percent
      };
    }).filter(item => item.total > 0); // Only show used types

    this.setData({
      total,
      completed,
      pending,
      completionRate,
      typeStats
    });
  }
});
