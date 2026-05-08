// app.js
App({
  globalData: {
    userInfo: null,
    isEyeProtect: false,
    warnDays: 3
  },

  onLaunch() {
    const userInfo = wx.getStorageSync('currentUser');
    if (userInfo) {
      this.globalData.userInfo = userInfo;
      this.globalData.isEyeProtect = userInfo.settings?.isEyeProtect || false;
      // 读取预警天数配置，默认3天
      this.globalData.warnDays = userInfo.settings?.warnDays || 3;
    }
  },

  updateTheme(isEyeProtect) {
    this.globalData.isEyeProtect = isEyeProtect;
    if (this.globalData.userInfo) {
      const user = this.globalData.userInfo;
      user.settings = user.settings || {};
      user.settings.isEyeProtect = isEyeProtect;
      wx.setStorageSync('currentUser', user);
      
      const users = wx.getStorageSync('users') || [];
      const index = users.findIndex(u => u.username === user.username);
      if (index > -1) {
        users[index] = user;
        wx.setStorageSync('users', users);
      }
    }
  },

  // 更新预警天数配置，同步到 globalData 和本地存储
  updateWarnDays(warnDays) {
    const days = parseInt(warnDays, 10);
    // 限制预警天数范围：1 ~ 30 天
    if (isNaN(days) || days < 1) {
      this.globalData.warnDays = 1;
    } else if (days > 30) {
      this.globalData.warnDays = 30;
    } else {
      this.globalData.warnDays = days;
    }

    if (this.globalData.userInfo) {
      const user = this.globalData.userInfo;
      user.settings = user.settings || {};
      user.settings.warnDays = this.globalData.warnDays;
      wx.setStorageSync('currentUser', user);

      // 同步更新 users 列表中对应的用户记录
      const users = wx.getStorageSync('users') || [];
      const index = users.findIndex(u => u.username === user.username);
      if (index > -1) {
        users[index] = user;
        wx.setStorageSync('users', users);
      }
    }
  }
});
