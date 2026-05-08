// pages/task/edit.js
const Storage = require('../../utils/storage');
const util = require('../../utils/util');
const app = getApp();

Page({
  data: {
    id: null,
    isEdit: false,
    title: '',
    desc: '',
    type: 'Work',
    priority: 'Medium',
    date: '',
    time: '',
    themeClass: ''
  },
  
  onLoad(options) {
    if (options.id) {
      this.loadTask(options.id);
    } else {
      // Default to today
      const now = new Date();
      this.setData({
        date: util.formatDate(now),
        time: '12:00'
      });
    }
  },
  
  onShow() {
    this.setData({
      themeClass: app.globalData.isEyeProtect ? 'theme-eye-protect' : ''
    });
  },

  loadTask(id) {
    const user = app.globalData.userInfo;
    const tasks = Storage.getTasks(user.id);
    const task = tasks.find(t => t.id === id);
    if (task) {
      let d = '', t = '';
      if (task.deadline) {
        const dt = new Date(task.deadline);
        d = util.formatDate(dt);
        const hours = dt.getHours();
        const mins = dt.getMinutes();
        t = `${hours < 10 ? '0'+hours : hours}:${mins < 10 ? '0'+mins : mins}`;
      }
      
      this.setData({
        id: task.id,
        isEdit: true,
        title: task.title,
        desc: task.desc,
        type: task.type,
        priority: task.priority,
        date: d,
        time: t
      });
    }
  },

  selectType(e) {
    this.setData({ type: e.currentTarget.dataset.value });
  },

  onPriorityChange(e) {
    this.setData({ priority: e.detail.value });
  },

  bindDateChange(e) {
    this.setData({ date: e.detail.value });
  },

  bindTimeChange(e) {
    this.setData({ time: e.detail.value });
  },

  saveTask() {
    const { id, title, desc, type, priority, date, time, isEdit } = this.data;
    if (!title) {
      wx.showToast({ title: 'Title is required', icon: 'none' });
      return;
    }
    
    let deadline = null;
    if (date && time) {
      deadline = new Date(`${date} ${time}`).getTime();
    }
    
    const user = app.globalData.userInfo;
    
    const taskData = {
      userId: user.id,
      title,
      desc,
      type,
      priority,
      deadline,
      status: 0 // Default to todo if new. If edit, we should preserve status?
      // Wait, if edit, we shouldn't reset status.
    };

    if (isEdit) {
      // Fetch original to keep status/created time
      const tasks = Storage.getTasks(user.id);
      const original = tasks.find(t => t.id === id);
      const updated = { ...original, ...taskData, status: original.status }; // Preserve status
      Storage.updateTask(updated);
    } else {
      Storage.addTask(taskData);
    }
    
    wx.navigateBack();
  },

  deleteTask() {
    if (this.data.id) {
       wx.showModal({
         title: 'Delete Task',
         content: 'Are you sure?',
         success: (res) => {
           if (res.confirm) {
             Storage.deleteTask(this.data.id);
             wx.navigateBack();
           }
         }
       });
    }
  },

  onShareAppMessage() {
    return {
      title: `Task: ${this.data.title}`,
      path: '/pages/index/index'
    };
  }
});
