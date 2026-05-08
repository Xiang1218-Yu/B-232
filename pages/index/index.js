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

  // 根据任务截止日期计算剩余天数和到期状态
  // 返回 { remainDays: Number, deadlineStatus: 'expired' | 'expiring' | 'normal' }
  calcDeadlineInfo(deadline, warnDays) {
    if (!deadline) {
      return { remainDays: null, deadlineStatus: 'normal' };
    }
    // 格式校验：deadline 必须为合法的日期时间戳或日期字符串
    // new Date() 对非法值返回 Invalid Date，其 getTime() 为 NaN
    const deadlineDate = new Date(deadline);
    if (isNaN(deadlineDate.getTime())) {
      return { remainDays: null, deadlineStatus: 'normal' };
    }
    // 将截止日期和当前日期都归零到当天零点，避免时分秒干扰天数计算
    const now = new Date();
    const nowZero = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const deadlineZero = new Date(deadlineDate.getFullYear(), deadlineDate.getMonth(), deadlineDate.getDate()).getTime();
    // 二次校验：归零后的时间戳仍需合法
    if (isNaN(deadlineZero) || isNaN(nowZero)) {
      return { remainDays: null, deadlineStatus: 'normal' };
    }
    // 计算剩余天数（向上取整，同一天为0天）
    const remainDays = Math.ceil((deadlineZero - nowZero) / (24 * 60 * 60 * 1000));
    // 判断到期状态：已过期 / 即将到期 / 正常
    let deadlineStatus = 'normal';
    if (remainDays < 0) {
      deadlineStatus = 'expired';
    } else if (remainDays <= warnDays) {
      deadlineStatus = 'expiring';
    }
    return { remainDays, deadlineStatus };
  },

  loadTasks() {
    const user = app.globalData.userInfo;
    if (!user) return;
    
    const tasks = Storage.getTasks(user.id);
    // 读取预警天数配置
    const warnDays = app.globalData.warnDays || 3;
    // 为每个任务计算剩余天数和到期状态
    tasks.forEach(task => {
      const info = this.calcDeadlineInfo(task.deadline, warnDays);
      task.remainDays = info.remainDays;
      task.deadlineStatus = info.deadlineStatus;
    });
    // 按创建时间降序排列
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
