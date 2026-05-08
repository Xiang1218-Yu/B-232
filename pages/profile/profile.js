// pages/profile/profile.js
const Storage = require('../../utils/storage');
const app = getApp();

Page({
  data: {
    user: null,
    initials: '',
    isEyeProtect: false,
    warningDays: 3,
    themeClass: ''
  },
  
  onShow() {
    const user = app.globalData.userInfo;
    if (!user) {
      wx.redirectTo({ url: '/pages/auth/login' });
      return;
    }
    
    // Initials
    const initials = user.nickname ? user.nickname.substring(0,2).toUpperCase() : 'U';
    
    // 获取预警天数配置，默认3天
    const warningDays = user.settings?.warningDays !== undefined 
      ? user.settings.warningDays 
      : 3;

    this.setData({
      user,
      initials,
      isEyeProtect: app.globalData.isEyeProtect,
      warningDays,
      themeClass: app.globalData.isEyeProtect ? 'theme-eye-protect' : ''
    });
  },

  toggleEyeMode(e) {
    const val = e.detail.value;
    app.updateTheme(val);
    this.setData({
      isEyeProtect: val,
      themeClass: val ? 'theme-eye-protect' : ''
    });
    // Need to trigger re-render on other tabs if they are active? 
    // They check app.globalData in onShow, so switching tabs will update them.
    // For immediate effect on this page, we updated local data.
  },

  // 更新预警天数
  updateWarningDays(e) {
    const inputValue = e.detail.value;
    
    // 首先验证是否为有效数字
    if (!inputValue || isNaN(inputValue)) {
      wx.showToast({
        title: '请输入有效的数字',
        icon: 'none'
      });
      // 恢复为之前的有效值
      this.setData({ warningDays: this.data.warningDays });
      return;
    }
    
    const days = parseInt(inputValue);
    
    // 验证输入，确保在1-30天之间
    if (days < 1 || days > 30) {
      wx.showToast({
        title: '请输入1-30天',
        icon: 'none'
      });
      return;
    }
    
    // 更新全局和存储
    if (app.globalData.userInfo) {
      const user = app.globalData.userInfo;
      user.settings = user.settings || {};
      user.settings.warningDays = days;
      wx.setStorageSync('currentUser', user);
      
      // 也更新用户列表中的配置
      const users = wx.getStorageSync('users') || [];
      const index = users.findIndex(u => u.username === user.username);
      if (index > -1) {
        users[index] = user;
        wx.setStorageSync('users', users);
      }
    }
    
    this.setData({ warningDays: days });
  },

  backupData() {
    try {
      const dataStr = Storage.exportData();
      wx.setClipboardData({
        data: dataStr,
        success: () => {
          wx.showToast({ title: 'Data copied!', icon: 'success' });
        }
      });
    } catch (e) {
      wx.showToast({ title: 'Backup failed', icon: 'none' });
    }
  },

  restoreData() {
    wx.showModal({
      title: 'Restore Data',
      content: 'This will OVERWRITE your current data with content from clipboard. Are you sure?',
      success: (res) => {
        if (res.confirm) {
          wx.getClipboardData({
            success: (clipboardRes) => {
              const success = Storage.importData(clipboardRes.data);
              if (success) {
                wx.showToast({ title: 'Restored!', icon: 'success' });
                // Re-login might be safe or re-load user
                const curr = Storage.getCurrentUser();
                if (curr) {
                  app.globalData.userInfo = curr;
                  app.updateTheme(curr.settings?.isEyeProtect || false);
                  this.onShow(); // Refresh UI
                } else {
                  wx.reLaunch({ url: '/pages/auth/login' });
                }
              } else {
                wx.showToast({ title: 'Invalid Data', icon: 'error' });
              }
            }
          });
        }
      }
    });
  },

  handleLogout() {
    Storage.logout();
    app.globalData.userInfo = null;
    wx.reLaunch({ url: '/pages/auth/login' });
  }
});
