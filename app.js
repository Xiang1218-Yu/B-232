// app.js
App({
  globalData: {
    userInfo: null,
    isEyeProtect: false
  },

  onLaunch() {
    // Check local storage for session
    const userInfo = wx.getStorageSync('currentUser');
    if (userInfo) {
      this.globalData.userInfo = userInfo;
      this.globalData.isEyeProtect = userInfo.settings?.isEyeProtect || false;
    }
  },

  updateTheme(isEyeProtect) {
    this.globalData.isEyeProtect = isEyeProtect;
    // Update current user settings in storage
    if (this.globalData.userInfo) {
      const user = this.globalData.userInfo;
      user.settings = user.settings || {};
      user.settings.isEyeProtect = isEyeProtect;
      wx.setStorageSync('currentUser', user);
      
      // Also update in the main users list
      const users = wx.getStorageSync('users') || [];
      const index = users.findIndex(u => u.username === user.username);
      if (index > -1) {
        users[index] = user;
        wx.setStorageSync('users', users);
      }
    }
  }
});
