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
    themeClass: '',
    warningDays: 3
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

    // 获取预警天数配置
    const warningDays = user.settings?.warningDays !== undefined 
      ? user.settings.warningDays 
      : 3;

    this.setData({
      themeClass: app.globalData.isEyeProtect ? 'theme-eye-protect' : '',
      warningDays
    });

    this.loadTasks();
  },

  /**
   * 计算任务的截止日期状态
   * @param {Number} deadline - 截止日期时间戳
   * @param {Number} warningDays - 预警天数
   * @returns {Object} 包含 daysLeft(剩余天数), status(状态: 'normal'|'warning'|'expired')
   */
  calculateDeadlineStatus(deadline, warningDays) {
    if (!deadline) {
      return { daysLeft: null, status: 'normal', displayText: '' };
    }
    
    // 获取今天0点的时间戳（只比较日期，不比较时间）
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const deadlineDate = new Date(deadline);
    const deadlineStart = new Date(deadlineDate.getFullYear(), deadlineDate.getMonth(), deadlineDate.getDate()).getTime();
    
    // 计算相差的天数
    const diffMs = deadlineStart - todayStart;
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    
    let status = 'normal';
    let displayText = '';
    
    if (daysLeft < 0) {
      // 已过期
      status = 'expired';
      displayText = `已过期 ${Math.abs(daysLeft)} 天`;
    } else if (daysLeft === 0) {
      // 今天到期
      status = 'warning';
      displayText = '今天到期';
    } else if (daysLeft <= warningDays) {
      // 即将到期（在预警天数内）
      status = 'warning';
      displayText = `剩余 ${daysLeft} 天`;
    } else {
      // 正常
      displayText = `剩余 ${daysLeft} 天`;
    }
    
    return { daysLeft, status, displayText };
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
    let { tasks, searchQuery, currentType, priorityFilter, showDone, warningDays } = this.data;
    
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

    // 为每个任务添加截止日期状态信息（用于高亮显示）
    res = res.map(task => {
      const deadlineStatus = this.calculateDeadlineStatus(task.deadline, warningDays);
      return {
        ...task,
        deadlineStatus: deadlineStatus.status,
        deadlineDisplay: deadlineStatus.displayText
      };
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
