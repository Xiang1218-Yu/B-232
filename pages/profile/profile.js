// pages/profile/profile.js
const Storage = require('../../utils/storage');
const app = getApp();

Page({
  data: {
    user: null,
    initials: '',
    isEyeProtect: false,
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

    this.setData({
      user,
      initials,
      isEyeProtect: app.globalData.isEyeProtect,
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
