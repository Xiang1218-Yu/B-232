// pages/auth/login.js
const Storage = require('../../utils/storage');
const app = getApp();

Page({
  data: {
    username: '',
    password: '',
    themeClass: ''
  },

  onShow() {
    this.setData({
      themeClass: app.globalData.isEyeProtect ? 'theme-eye-protect' : ''
    });
  },

  handleLogin() {
    if (!this.data.username || !this.data.password) {
      wx.showToast({ title: 'Please fill all fields', icon: 'none' });
      return;
    }

    const user = Storage.login(this.data.username, this.data.password);
    if (user) {
      app.globalData.userInfo = user;
      app.updateTheme(user.settings?.isEyeProtect || false);
      wx.showToast({ title: 'Welcome back!', icon: 'success' });
      setTimeout(() => {
        wx.switchTab({ url: '/pages/index/index' });
      }, 1000);
    } else {
      wx.showToast({ title: 'Invalid credentials', icon: 'error' });
    }
  },

  goToRegister() {
    wx.navigateTo({ url: '/pages/auth/register' });
  }
});
