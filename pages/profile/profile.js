// pages/profile/profile.js
const Storage = require('../../utils/storage');
const app = getApp();

Page({
  data: {
    user: null,
    initials: '',
    isEyeProtect: false,
    warnDays: 3,
    themeClass: ''
  },
  
  onShow() {
    const user = app.globalData.userInfo;
    if (!user) {
      wx.redirectTo({ url: '/pages/auth/login' });
      return;
    }
    
    const initials = user.nickname ? user.nickname.substring(0,2).toUpperCase() : 'U';

    this.setData({
      user,
      initials,
      isEyeProtect: app.globalData.isEyeProtect,
      // 读取当前预警天数配置
      warnDays: app.globalData.warnDays,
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
  },

  // 预警天数输入事件：实时校验并更新本地 data，拒绝负数和超大值
  onWarnDaysInput(e) {
    let val = e.detail.value;
    // 去除首尾空格
    val = val.trim();
    // 空字符串允许保留（用户可能正在清空重输）
    if (val === '') {
      this.setData({ warnDays: '' });
      return;
    }
    let days = parseInt(val, 10);
    // 非数字或负数，回退为最小值1
    if (isNaN(days) || days < 1) {
      days = 1;
    }
    // 超过30天，限制为30
    if (days > 30) {
      days = 30;
    }
    this.setData({ warnDays: days });
  },

  // 预警天数失焦或确认时保存到全局和本地存储
  onWarnDaysConfirm(e) {
    let val = e.detail.value;
    // 空值时回退为默认3天
    if (!val || val.trim() === '') {
      val = 3;
    }
    app.updateWarnDays(val);
    this.setData({
      warnDays: app.globalData.warnDays
    });
    wx.showToast({ title: 'Saved', icon: 'success' });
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
