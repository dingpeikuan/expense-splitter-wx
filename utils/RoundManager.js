/**
 * 轮次管理器模块
 * 负责管理支出轮次相关的数据和操作
 */

/**
 * 基础轮次管理器类
 */
const RoundManager = function(dataManager) {
  this.dataManager = dataManager;
  
  /**
   * 添加新轮次
   * @returns {Object} 新创建的轮次对象
   */
  this.addRound = function() {
    const rounds = this.dataManager.getRounds();
    const newRound = {
      id: Date.now().toString(),
      name: '第' + (rounds.length + 1) + '轮',
      participants: this.dataManager.getAllParticipants(),
      expenses: [],
      timestamp: new Date().getTime()
    };
    
    rounds.push(newRound);
    this.dataManager.setRounds(rounds);
    this.dataManager.setCurrentRound(rounds.length - 1);
    
    return newRound;
  };
  
  /**
   * 切换轮次
   * @param {number} roundIndex - 轮次索引
   * @returns {boolean} 是否切换成功
   */
  this.switchRound = function(roundIndex) {
    return this.dataManager.setCurrentRound(roundIndex);
  };
  
  /**
   * 移除轮次
   * @param {string} roundId - 轮次ID
   * @returns {boolean} 是否移除成功
   */
  this.removeRound = function(roundId) {
    const rounds = this.dataManager.getRounds();
    const filteredRounds = rounds.filter(round => round.id !== roundId);
    
    if (filteredRounds.length === rounds.length) {
      return false;
    }
    
    // 如果移除的是当前轮次，自动切换到第一个轮次
    const currentRoundIndex = this.dataManager.currentRound;
    const removedRoundIndex = rounds.findIndex(r => r.id === roundId);
    
    // 重新排序剩余轮次的名称
    filteredRounds.forEach((round, index) => {
      round.name = '第' + (index + 1) + '轮';
    });
    
    this.dataManager.setRounds(filteredRounds);
    
    // 调整当前轮次索引
    if (removedRoundIndex <= currentRoundIndex && filteredRounds.length > 0) {
      const newIndex = Math.min(currentRoundIndex - 1, filteredRounds.length - 1);
      this.dataManager.setCurrentRound(newIndex);
    } else if (filteredRounds.length === 0) {
      // 如果没有轮次了，创建一个默认轮次
      this.addRound();
    }
    
    return true;
  };
  
  /**
   * 获取当前轮次索引
   * @returns {number} 当前轮次索引
   */
  this.getCurrentRoundIndex = function() {
    return this.dataManager.currentRound;
  };
  
  /**
   * 获取当前轮次数据
   * @returns {Object} 当前轮次对象
   */
  this.getCurrentRound = function() {
    return this.dataManager.getCurrentRoundData();
  };
  
  /**
   * 获取所有轮次
   * @returns {Array} 轮次数组
   */
  this.getAllRounds = function() {
    return this.dataManager.getRounds();
  };
  
  /**
   * 重置所有轮次
   * 清空现有轮次并创建一个默认轮次
   */
  this.resetAllRounds = function() {
    // 清空轮次数据
    this.dataManager.setRounds([]);
    // 创建一个默认轮次
    this.addRound();
  };
  
  /**
   * 获取所有轮次（getAllRounds的别名，用于兼容测试）
   * @returns {Array} 轮次数组
   */
  this.getRounds = function() {
    return this.getAllRounds();
  };
  
  /**
   * 根据ID获取轮次
   * @param {string} roundId - 轮次ID
   * @returns {Object|null} 轮次对象或null
   */
  this.getRoundById = function(roundId) {
    const rounds = this.getAllRounds();
    return rounds.find(round => round.id === roundId) || null;
  };
  
  /**
   * 更新轮次信息
   * @param {string} roundId - 轮次ID
   * @param {Object} updates - 更新的信息
   * @returns {boolean} 是否更新成功
   */
  this.updateRound = function(roundId, updates) {
    const rounds = this.dataManager.getRounds();
    const index = rounds.findIndex(round => round.id === roundId);
    
    if (index === -1) {
      return false;
    }
    
    rounds[index] = {
      ...rounds[index],
      ...updates
    };
    
    this.dataManager.setRounds(rounds);
    return true;
  };
  
  /**
   * 清空所有轮次
   * @returns {boolean} 是否清空成功
   */
  this.clearAllRounds = function() {
    const success = this.dataManager.setRounds([]);
    if (success) {
      this.addRound(); // 清空后创建一个默认轮次
    }
    return success;
  };
};

/**
 * 增强的轮次管理器类
 */
const EnhancedRoundManager = function(dataManager) {
  // 继承基础轮次管理器
  const baseManager = new RoundManager(dataManager);
  
  /**
   * 初始化轮次数据
   */
  this.initRounds = function() {
    const rounds = dataManager.getRounds();
    
    // 确保至少有一个轮次
    if (rounds.length === 0) {
      baseManager.addRound();
    }
    
    return rounds;
  };
  
  /**
   * 获取轮次列表（增强版，包含额外信息）
   * @returns {Array} 增强的轮次列表
   */
  this.getRoundsList = function() {
    const rounds = baseManager.getAllRounds();
    
    return rounds.map(round => {
      // 计算轮次的统计信息
      const expenses = round.expenses || [];
      const totalExpense = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
      const participantCount = round.participants ? round.participants.length : 0;
      
      return {
        ...round,
        totalExpense,
        expenseCount: expenses.length,
        participantCount,
        formattedDate: this._formatDate(round.timestamp)
      };
    }).sort((a, b) => b.timestamp - a.timestamp); // 按时间倒序排序
  };
  
  /**
   * 创建新轮次
   * @param {Object} options - 轮次选项
   * @returns {Object} 创建的轮次对象
   */
  this.createRound = function(options = {}) {
    const rounds = dataManager.getRounds();
    
    const newRound = {
      id: Date.now().toString(),
      name: options.name || `轮次 ${rounds.length + 1}`,
      participants: options.participants || dataManager.getAllParticipants(),
      expenses: options.expenses || [],
      timestamp: new Date().getTime(),
      description: options.description || ''
    };
    
    rounds.push(newRound);
    dataManager.setRounds(rounds);
    dataManager.setCurrentRound(rounds.length - 1);
    
    return newRound;
  };
  
  /**
   * 删除轮次
   * @param {string} roundId - 轮次ID
   * @returns {boolean} 是否删除成功
   */
  this.deleteRound = function(roundId) {
    return baseManager.removeRound(roundId);
  };
  
  /**
   * 复制轮次
   * @param {string} roundId - 要复制的轮次ID
   * @returns {Object|null} 新创建的轮次或null
   */
  this.duplicateRound = function(roundId) {
    const sourceRound = this.getRoundById(roundId);
    if (!sourceRound) {
      return null;
    }
    
    const newRound = this.createRound({
      name: sourceRound.name + ' (副本)',
      participants: [...sourceRound.participants],
      expenses: [...(sourceRound.expenses || [])]
    });
    
    return newRound;
  };
  
  /**
   * 格式化日期
   * @private
   * @param {number} timestamp - 时间戳
   * @returns {string} 格式化后的日期字符串
   */
  this._formatDate = function(timestamp) {
    if (!timestamp) {
      return '';
    }
    
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  };
  
  // 继承基础方法
  this.getCurrentRound = () => baseManager.getCurrentRound();
  this.getCurrentRoundData = () => baseManager.getCurrentRound(); // 添加缺失的方法，与getCurrentRound功能相同
  this.getAllRounds = () => baseManager.getAllRounds();
  this.getRoundById = (id) => baseManager.getRoundById(id);
  this.switchRound = (index) => baseManager.switchRound(index);
  this.updateRound = (id, updates) => baseManager.updateRound(id, updates);
  this.clearAllRounds = () => baseManager.clearAllRounds();
};

module.exports = {
  RoundManager,
  EnhancedRoundManager
};