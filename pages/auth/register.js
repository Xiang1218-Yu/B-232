// pages/auth/register.js
const Storage = require('../../utils/storage');
const app = getApp();

Page({
  data: {
    username: '',
    nickname: '',
    password: '',
    confirmPassword: '',
    themeClass: ''
  },
  
  onShow() {
    this.setData({
      themeClass: app.globalData.isEyeProtect ? 'theme-eye-protect' : ''
    });
  },

  handleRegister() {
    const { username, nickname, password, confirmPassword } = this.data;
    if (!username || !nickname || !password) {
      wx.showToast({ title: 'Please fill required fields', icon: 'none' });
      return;
    }
    if (password !== confirmPassword) {
      wx.showToast({ title: 'Passwords do not match', icon: 'none' });
      return;
    }

    try {
      const newUser = {
        id: Date.now().toString(),
        username,
        nickname,
        password,
        settings: { isEyeProtect: false }
      };
      
      Storage.saveUser(newUser);
      
      wx.showToast({ title: 'Registration Success', icon: 'success' });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  goBack() {
    wx.navigateBack();
  }
});
