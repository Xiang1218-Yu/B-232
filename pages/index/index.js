// pages/index/index.js
const Storage = require('../../utils/storage');
const app = getApp();

Page({
  data: {
    tasks: [],
    filteredTasks: [],
    searchQuery: '',
    currentType: 'All',
    priorityFilter: 'All Priorities',
    showDone: false,
    themeClass: ''
  },
  
  onLoad() {
    // Initial load
  },

  onShow() {
    // Check if user logged in
    const user = app.globalData.userInfo;
    if (!user) {
      wx.redirectTo({ url: '/pages/auth/login' });
      return;
    }

    this.setData({
      themeClass: app.globalData.isEyeProtect ? 'theme-eye-protect' : ''
    });

    this.loadTasks();
  },

  loadTasks() {
    const user = app.globalData.userInfo;
    if (!user) return;
    
    const tasks = Storage.getTasks(user.id);
    // Sort by create time desc default
    tasks.sort((a,b) => b.createdAt - a.createdAt);
    
    this.setData({ tasks }, () => {
      this.applyFilters();
    });
  },

  applyFilters() {
    let { tasks, searchQuery, currentType, priorityFilter, showDone } = this.data;
    
    let res = tasks.filter(t => {
      // 1. Status
      // showDone true => show ONLY done (status 1)
      // showDone false => show ONLY undone (status 0)
      if (showDone) {
        if (t.status !== 1) return false;
      } else {
        if (t.status !== 0) return false;
      }
      
      // 2. Type
      if (currentType !== 'All' && t.type !== currentType) return false;
      
      // 3. Priority
      if (priorityFilter !== 'All Priorities' && t.priority !== priorityFilter) return false;
      
      // 4. Search
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return t.title.toLowerCase().includes(q) || (t.desc && t.desc.toLowerCase().includes(q));
      }
      return true;
    });

    // Custom sorting: Incomplete first, then Priority (High>Med>Low), then Deadline
    res.sort((a, b) => {
      if (a.status !== b.status) return a.status - b.status;
      
      const pMap = { 'High': 3, 'Medium': 2, 'Low': 1 };
      if (pMap[a.priority] !== pMap[b.priority]) {
         return pMap[b.priority] - pMap[a.priority];
      }
      
      return (a.deadline || 0) - (b.deadline || 0);
    });

    this.setData({ filteredTasks: res });
  },

  onSearchInput(e) {
    this.setData({ searchQuery: e.detail.value }, this.applyFilters);
  },

  switchType(e) {
    this.setData({ currentType: e.currentTarget.dataset.type }, this.applyFilters);
  },

  onPriorityChange(e) {
    const map = ['All Priorities', 'High', 'Medium', 'Low'];
    this.setData({ priorityFilter: map[e.detail.value] }, this.applyFilters);
  },

  toggleShowDone() {
    this.setData({ showDone: !this.data.showDone }, this.applyFilters);
  },

  toggleTaskStatus(e) {
    const id = e.currentTarget.dataset.id;
    const task = this.data.tasks.find(t => t.id === id);
    if (task) {
      this._updateTaskStatus(task);
      if (task.status === 1) {
        wx.showToast({ title: 'Task Completed', icon: 'success' });
      }
    }
  },

  _updateTaskStatus(task) {
    task.status = task.status === 0 ? 1 : 0;
    if (task.status === 1) task.completedTime = Date.now();
    else task.completedTime = null;
    
    Storage.updateTask(task);
    this.loadTasks();
  },

  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/task/edit?id=${id}` });
  },

  addTask() {
    wx.navigateTo({ url: '/pages/task/edit' });
  }
});
