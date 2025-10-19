// app.js
// 导入管理器模块
const ParticipantManager = require('./utils/ParticipantManager.js');
const { RoundManager, EnhancedRoundManager } = require('./utils/RoundManager.js');
const ExpenseManager = require('./utils/ExpenseManager.js');
const CalculationManager = require('./utils/CalculationManager.js');
const ResultManager = require('./utils/ResultManager.js');

App({
  onLaunch: function () {
    // 创建统一数据存储管理器
    this.dataStore = new this.DataStore();
    
    // 创建实例
    this.dataManager = new this.DataManager(this.dataStore);
    this.participantManager = new ParticipantManager(this.dataManager);
    this.expenseManager = new ExpenseManager(this.dataManager);
    this.roundManager = new RoundManager(this.dataManager);
    this.enhancedRoundManager = new EnhancedRoundManager(this.dataManager);
    this.calculationManager = new CalculationManager(this.dataManager);
    this.resultManager = new ResultManager(this.calculationManager, this.participantManager);
    
    // 可选：运行模块测试（开发阶段使用）
    if (this.globalData.enableModuleTests) {
      const testModule = require('./utils/testModules.js');
      // 传入this作为app实例，避免在测试模块中直接调用getApp()
      testModule.testModules(this);
    }
  },
  
  // 全局数据
  globalData: {
    userInfo: null,
    tempViewRound: null, // 用于临时保存查看的历史记录
    calculationResults: null,
    pageTransition: {
      direction: 'forward', // forward: 前进, backward: 后退
      duration: 300
    },
    // 开发测试标志
    enableModuleTests: true // 设为false可禁用测试模块
  },

  onShow: function (options) {
    // 小程序显示时的逻辑
  },

  onHide: function () {
    // 小程序隐藏时的逻辑
  },

  onError: function (msg) {
    console.error('小程序发生错误:', msg);
  },

  // 设置页面切换方向
  setPageTransition: function(direction) {
    this.globalData.pageTransition.direction = direction;
  },

  // 获取页面切换动画类名
  getPageTransitionClass: function() {
    const transition = this.globalData.pageTransition;
    return transition.direction === 'forward' ? 'page-transition-forward' : 'page-transition-backward';
  },


  
  // 统一数据存储管理器 - 负责所有数据的存取和持久化
  DataStore: function() {
    const STORAGE_KEY = 'expense_splitter_data';
    
    // 核心数据结构
    let store = {
      participants: [],
      rounds: [],
      currentRoundIndex: 0,
      calculationResults: null,
      appSettings: {
        currency: '¥',
        decimalPlaces: 2,
        theme: 'light'
      }
    };
    
    // 缓存机制
    this.cache = {
      lastSaveTime: 0
    };
    
    // 性能优化：批量保存延迟
    this.saveTimeout = null;
    this.pendingSave = false;
    
    // 初始化数据存储
    this.init = function() {
      try {
        // 检查缓存是否有效（5分钟内）
        const now = Date.now();
        const savedData = wx.getStorageSync(STORAGE_KEY);
        
        if (savedData) {
          store = {
            ...store,
            ...savedData
          };
          // 确保数据结构完整
          this.ensureDataIntegrity();
          this.cache.lastSaveTime = now;
        }
        
        console.log('数据存储初始化完成');
      } catch (error) {
        console.error('初始化数据存储失败:', error);
      }
    };
    
    // 确保数据结构完整性
    this.ensureDataIntegrity = function() {
      // 确保数组存在
      if (!Array.isArray(store.participants)) {
        store.participants = [];
      }
      if (!Array.isArray(store.rounds)) {
        store.rounds = [];
      }
      
      // 确保至少有一个轮次
      if (store.rounds.length === 0) {
        this.createEmptyRound();
      }
      
      // 确保当前轮次索引有效
      if (store.currentRoundIndex < 0 || store.currentRoundIndex >= store.rounds.length) {
        store.currentRoundIndex = 0;
      }
      
      // 确保每个轮次的数据结构完整
      store.rounds = store.rounds.map(round => ({
        id: round.id || Date.now().toString(),
        name: round.name || `轮次 ${store.rounds.indexOf(round) + 1}`,
        timestamp: round.timestamp || new Date().getTime(),
        expenses: round.expenses || [],
        participants: round.participants || []
      }));
    };
    
    // 创建空轮次
    this.createEmptyRound = function() {
      const newRound = {
        id: Date.now().toString(),
        name: `轮次 ${store.rounds.length + 1}`,
        timestamp: new Date().getTime(),
        expenses: [],
        participants: []
      };
      store.rounds.push(newRound);
      store.currentRoundIndex = store.rounds.length - 1;
      return newRound;
    };
    
    // 批量保存数据
    this.saveData = function() {
      // 性能优化：批量保存，避免频繁写入
      if (this.saveTimeout) {
        clearTimeout(this.saveTimeout);
      }
      
      this.pendingSave = true;
      
      this.saveTimeout = setTimeout(() => {
        this._saveDataImmediately();
      }, 500); // 延迟500ms批量保存
    };
    
    // 立即保存数据
    this._saveDataImmediately = function() {
      try {
        // 更新缓存时间
        this.cache.lastSaveTime = Date.now();
        
        // 保存到本地存储
        wx.setStorageSync(STORAGE_KEY, store);
        
        this.pendingSave = false;
        console.log('数据保存完成');
      } catch (error) {
        console.error('保存数据失败:', error);
      }
    };
    
    // 强制立即保存数据
    this.saveDataImmediately = function() {
      if (this.saveTimeout) {
        clearTimeout(this.saveTimeout);
      }
      this._saveDataImmediately();
    };
    
    // 参与者相关操作
    this.getParticipants = function() {
      return [...store.participants];
    };
    
    this.setParticipants = function(participants) {
      store.participants = participants;
      this.saveData();
      return true;
    };
    
    // 轮次相关操作
    this.getRounds = function() {
      return [...store.rounds];
    };
    
    this.setRounds = function(rounds) {
      store.rounds = rounds;
      this.saveData();
      return true;
    };
    
    this.getCurrentRoundIndex = function() {
      return store.currentRoundIndex;
    };
    
    this.setCurrentRoundIndex = function(index) {
      if (index >= 0 && index < store.rounds.length) {
        store.currentRoundIndex = index;
        this.saveData();
        return true;
      }
      return false;
    };
    
    this.getCurrentRound = function() {
      return store.rounds[store.currentRoundIndex] || null;
    };
    
    // 计算结果相关操作
    this.getCalculationResults = function() {
      return store.calculationResults;
    };
    
    this.setCalculationResults = function(results) {
      store.calculationResults = results;
      this.saveData();
      return true;
    };
    
    // 清空所有数据
    this.clearAll = function() {
      try {
        store = {
          participants: [],
          rounds: [],
          currentRoundIndex: 0,
          calculationResults: null,
          appSettings: store.appSettings
        };
        this.createEmptyRound();
        this.saveDataImmediately();
        return true;
      } catch (error) {
        console.error('清空数据失败:', error);
        return false;
      }
    };
    
    // 获取存储大小信息
    this.getStorageInfo = function() {
      try {
        const dataStr = JSON.stringify(store);
        return {
          size: new Blob([dataStr]).size,
          itemCount: Object.keys(store).length
        };
      } catch (error) {
        console.error('获取存储信息失败:', error);
        return null;
      }
    };
    
    // 初始化
    this.init();
  },
  
  // 数据管理器类 - 提供业务逻辑层的数据访问接口
  DataManager: function(dataStore) {
    this.dataStore = dataStore;
    this.currentRound = dataStore.getCurrentRoundIndex();
    
    // 获取所有参与者
    this.getAllParticipants = function() {
      return this.dataStore.getParticipants();
    };
    
    // 设置所有参与者
    this.setAllParticipants = function(participants) {
      return this.dataStore.setParticipants(participants);
    };
    
    // 保存参与者数据
    this.saveParticipants = function() {
      // 保存操作已在setParticipants中完成
      return true;
    };
    
    // 获取轮次数据
    this.getRounds = function() {
      return this.dataStore.getRounds();
    };
    
    // 设置轮次数据
    this.setRounds = function(rounds) {
      return this.dataStore.setRounds(rounds);
    };
    
    // 设置当前轮次
    this.setCurrentRound = function(roundIndex) {
      const result = this.dataStore.setCurrentRoundIndex(roundIndex);
      if (result) {
        this.currentRound = roundIndex;
      }
      return result;
    };
    
    // 添加新轮次
    this.addRound = function() {
      const rounds = this.getRounds();
      const newRound = {
        id: Date.now().toString(),
        name: '第' + (rounds.length + 1) + '轮',
        participants: this.getAllParticipants(),
        expenses: [],
        timestamp: new Date().getTime()
      };
      
      rounds.push(newRound);
      this.setRounds(rounds);
      this.setCurrentRound(rounds.length - 1);
      
      return newRound;
    };
    
    // 获取当前轮次数据
    this.getCurrentRoundData = function() {
      const round = this.dataStore.getCurrentRound();
      // 确保返回的轮次对象包含必要的expenses属性
      if (round) {
        return {
          ...round,
          expenses: round.expenses || []
        };
      }
      return null;
    };
    
    // 清空所有数据
    this.clearAllData = function() {
      const result = this.dataStore.clearAll();
      if (result) {
        this.currentRound = 0;
      }
      return result;
    };
    
    // 立即保存数据
    this.saveDataImmediately = function() {
      return this.dataStore.saveDataImmediately();
    };
    
    // 批量保存数据
    this.saveData = function() {
      return this.dataStore.saveData();
    };
    
    // 加载数据（兼容旧方法）
    this.loadData = function() {
      // 数据已在DataStore初始化时加载
      console.log('数据加载完成');
    }
  },
  

  

  

  

  

  

});