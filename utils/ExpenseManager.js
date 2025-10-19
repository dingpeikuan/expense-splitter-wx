/**
 * 支出管理器模块
 * 负责管理支出记录相关的数据和操作
 */

/**
 * 支出管理器类
 */
const ExpenseManager = function(dataManager) {
  this.dataManager = dataManager;
  
  /**
   * 添加支出记录
   * @param {Object} expenseData - 支出数据
   * @returns {Object|null} 添加的支出记录或null
   */
  this.addExpense = function(expenseData) {
    if (!expenseData || !expenseData.name || expenseData.amount === undefined || 
        !expenseData.payerId || isNaN(parseFloat(expenseData.amount)) || 
        parseFloat(expenseData.amount) < 0) {
      return null;
    }
    
    let currentRound = this.dataManager.getCurrentRoundData();
    if (!currentRound) {
      // 如果没有当前轮次，创建一个新轮次
      currentRound = this.dataManager.addRound();
      if (!currentRound) {
        return null;
      }
    }
    
    const newExpense = {
      id: Date.now().toString(),
      name: expenseData.name.trim(),
      amount: parseFloat(expenseData.amount),
      payerId: expenseData.payerId,
      participants: expenseData.participants || [],
      isShared: expenseData.isShared !== false, // 默认是分摊的
      timestamp: new Date().getTime(),
      category: expenseData.category || '其他',
      note: expenseData.note || ''
    };
    
    // 确保支出数组存在
    if (!currentRound.expenses) {
      currentRound.expenses = [];
    }
    
    // 检查当前轮次中是否已存在该支付人的费用记录
    const existingExpenseIndex = currentRound.expenses.findIndex(
      expense => expense.payerId === expenseData.payerId
    );
    
    if (existingExpenseIndex !== -1) {
      // 返回特殊错误对象，指示已存在该支付人的费用
      return { error: 'duplicate_payer', existingExpense: currentRound.expenses[existingExpenseIndex] };
    }
    
    // 更新当前轮次
    currentRound.expenses.push(newExpense);
    
    // 获取所有轮次并更新
    const rounds = this.dataManager.getRounds();
    const currentRoundIndex = this.dataManager.currentRound;
    
    if (currentRoundIndex >= 0 && currentRoundIndex < rounds.length) {
      rounds[currentRoundIndex] = currentRound;
      this.dataManager.setRounds(rounds);
      return newExpense;
    }
    
    return null;
  };
  
  /**
   * 移除支出记录
   * @param {string} expenseId - 支出记录ID
   * @returns {boolean} 是否成功移除
   */
  this.removeExpense = function(expenseId) {
    const currentRound = this.dataManager.getCurrentRoundData();
    if (!currentRound || !currentRound.expenses) {
      return false;
    }
    
    const filteredExpenses = currentRound.expenses.filter(expense => expense.id !== expenseId);
    
    if (filteredExpenses.length === currentRound.expenses.length) {
      return false;
    }
    
    // 更新当前轮次
    currentRound.expenses = filteredExpenses;
    
    // 获取所有轮次并更新
    const rounds = this.dataManager.getRounds();
    const currentRoundIndex = this.dataManager.currentRound;
    
    if (currentRoundIndex >= 0 && currentRoundIndex < rounds.length) {
      rounds[currentRoundIndex] = currentRound;
      this.dataManager.setRounds(rounds);
      return true;
    }
    
    return false;
  };
  
  /**
   * 更新支出记录
   * @param {string} expenseId - 支出记录ID
   * @param {Object} updates - 更新的数据
   * @returns {boolean} 是否更新成功
   */
  this.updateExpense = function(expenseId, updates) {
    const currentRound = this.dataManager.getCurrentRoundData();
    if (!currentRound || !currentRound.expenses) {
      return false;
    }
    
    const expenseIndex = currentRound.expenses.findIndex(expense => expense.id === expenseId);
    if (expenseIndex === -1) {
      return false;
    }
    
    // 验证更新数据
    if (updates.amount !== undefined) {
      const amount = parseFloat(updates.amount);
      if (isNaN(amount) || amount <= 0) {
        return false;
      }
      updates.amount = amount;
    }
    
    if (updates.name !== undefined) {
      if (!updates.name || updates.name.trim() === '') {
        return false;
      }
      updates.name = updates.name.trim();
    }
    
    // 应用更新
    currentRound.expenses[expenseIndex] = {
      ...currentRound.expenses[expenseIndex],
      ...updates,
      timestamp: new Date().getTime() // 更新时间戳
    };
    
    // 获取所有轮次并更新
    const rounds = this.dataManager.getRounds();
    const currentRoundIndex = this.dataManager.currentRound;
    
    if (currentRoundIndex >= 0 && currentRoundIndex < rounds.length) {
      rounds[currentRoundIndex] = currentRound;
      this.dataManager.setRounds(rounds);
      return true;
    }
    
    return false;
  };
  
  /**
   * 获取当前轮次的所有支出
   * @returns {Array} 支出记录数组
   */
  this.getExpenses = function() {
    const currentRound = this.dataManager.getCurrentRoundData();
    return currentRound && currentRound.expenses ? [...currentRound.expenses] : [];
  };
  
  /**
   * 根据ID获取支出记录
   * @param {string} expenseId - 支出记录ID
   * @returns {Object|null} 支出记录对象或null
   */
  this.getExpenseById = function(expenseId) {
    const expenses = this.getExpenses();
    return expenses.find(expense => expense.id === expenseId) || null;
  };
  
  /**
   * 获取某个参与者的支出总额
   * @param {string} participantId - 参与者ID
   * @returns {number} 支出总额
   */
  this.getParticipantTotalExpense = function(participantId) {
    const expenses = this.getExpenses();
    return expenses
      .filter(expense => expense.payerId === participantId)
      .reduce((total, expense) => total + expense.amount, 0);
  };
  
  /**
   * 获取按类别分组的支出
   * @returns {Object} 按类别分组的支出数据
   */
  this.getExpensesByCategory = function() {
    const expenses = this.getExpenses();
    const categoryData = {};
    
    expenses.forEach(expense => {
      const category = expense.category || '其他';
      if (!categoryData[category]) {
        categoryData[category] = {
          total: 0,
          count: 0,
          expenses: []
        };
      }
      
      categoryData[category].total += expense.amount;
      categoryData[category].count += 1;
      categoryData[category].expenses.push(expense);
    });
    
    return categoryData;
  };
  
  /**
   * 清空当前轮次的所有支出
   * @returns {boolean} 是否清空成功
   */
  this.clearAllExpenses = function() {
    const currentRound = this.dataManager.getCurrentRoundData();
    if (!currentRound) {
      return false;
    }
    
    currentRound.expenses = [];
    
    // 获取所有轮次并更新
    const rounds = this.dataManager.getRounds();
    const currentRoundIndex = this.dataManager.currentRound;
    
    if (currentRoundIndex >= 0 && currentRoundIndex < rounds.length) {
      rounds[currentRoundIndex] = currentRound;
      this.dataManager.setRounds(rounds);
      return true;
    }
    
    return false;
  };
  
  /**
   * 计算当前轮次的总支出
   * @returns {number} 总支出金额
   */
  this.calculateTotalExpense = function() {
    const expenses = this.getExpenses();
    return expenses.reduce((total, expense) => total + expense.amount, 0);
  };
  
  /**
   * 导出支出数据
   * @returns {Object} 导出的数据对象
   */
  this.exportExpenses = function() {
    const currentRound = this.dataManager.getCurrentRoundData();
    const expenses = this.getExpenses();
    const participants = this.dataManager.getAllParticipants();
    
    // 创建参与者ID到名称的映射
    const participantMap = {};
    participants.forEach(participant => {
      participantMap[participant.id] = participant.name;
    });
    
    // 格式化导出数据
    const exportData = expenses.map(expense => {
      return {
        名称: expense.name,
        金额: expense.amount,
        支付者: participantMap[expense.payerId] || '未知',
        是否分摊: expense.isShared ? '是' : '否',
        类别: expense.category,
        时间: new Date(expense.timestamp).toLocaleString(),
        备注: expense.note
      };
    });
    
    return {
      轮次信息: {
        名称: currentRound.name,
        时间: new Date(currentRound.timestamp).toLocaleString(),
        总支出: this.calculateTotalExpense(),
        支出项数: expenses.length
      },
      支出明细: exportData
    };
  };
};

module.exports = ExpenseManager;