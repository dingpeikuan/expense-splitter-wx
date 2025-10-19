/**
 * 结果管理器模块
 * 负责处理计算结果的格式化、展示和保存
 */

/**
 * 结果管理器类
 */
const ResultManager = function(calculationManager, participantManager) {
  this.calculationManager = calculationManager;
  this.participantManager = participantManager;
  
  /**
   * 获取计算结果
   * @returns {Object|null} 计算结果对象
   */
  this.getCalculationResults = function() {
    return this.calculationManager.calculate();
  };
  
  /**
   * 格式化结果用于显示
   * @param {Object} results - 计算结果
   * @returns {Object} 格式化后的结果数据
   */
  this.formatResultsForDisplay = function(results) {
    if (!results) {
      return {
        totalAmount: 0,
        averageAmount: 0,
        balanceList: [],
        transferList: [],
        roundResults: []
      };
    }
    
    // 确保金额精度为两位小数
    const formatAmount = (amount) => {
      return parseFloat(parseFloat(amount).toFixed(2));
    };
    
    // 格式化余额列表 - 优先使用participants字段（新格式），如果没有则使用balances（旧格式）
    let balanceList = [];
    if (results.participants && Array.isArray(results.participants)) {
      balanceList = results.participants.map(participant => ({
        id: participant.id,
        name: participant.name,
        balance: formatAmount(participant.balance),
        totalPaid: formatAmount(participant.totalPaid || 0),
        totalOwed: formatAmount(participant.totalOwed || 0)
      })).sort((a, b) => b.balance - a.balance);
    } else if (results.balances && Array.isArray(results.balances)) {
      balanceList = results.balances.map(balance => ({
        id: balance.id,
        name: balance.name,
        balance: formatAmount(balance.balance),
        totalPaid: formatAmount(balance.totalPaid || 0),
        totalOwed: formatAmount(balance.totalOwed || 0)
      })).sort((a, b) => b.balance - a.balance);
    }
    
    // 格式化转账列表 - 优先使用globalTransfers（新格式），如果没有则使用transfers（旧格式）
    let transferList = [];
    if (results.globalTransfers && Array.isArray(results.globalTransfers)) {
      transferList = results.globalTransfers.map(transfer => ({
        id: transfer.id,
        from: transfer.from,
        fromId: transfer.fromId,
        to: transfer.to,
        toId: transfer.toId,
        amount: formatAmount(transfer.amount),
        roundNumber: transfer.roundNumber
      }));
    } else if (results.transfers && Array.isArray(results.transfers)) {
      transferList = results.transfers.map(transfer => ({
        id: transfer.id,
        from: transfer.from,
        fromId: transfer.fromId,
        to: transfer.to,
        toId: transfer.toId,
        amount: formatAmount(transfer.amount),
        roundNumber: transfer.roundNumber
      }));
    }
    
    // 格式化轮次结果（如果有）
    let formattedRoundResults = [];
    if (results.roundResults && Array.isArray(results.roundResults)) {
      formattedRoundResults = results.roundResults.map(round => ({
        id: round.id,
        name: round.name,
        roundIndex: round.roundIndex,
        totalExpense: formatAmount(round.totalExpense || 0),
        participants: (round.participants && Array.isArray(round.participants)) ? round.participants.map(p => ({
          ...p,
          totalPaid: formatAmount(p.totalPaid || 0),
          totalOwed: formatAmount(p.totalOwed || 0),
          balance: formatAmount(p.balance || 0)
        })) : [],
        transfers: (round.transfers && Array.isArray(round.transfers)) ? round.transfers.map(t => ({
          ...t,
          amount: formatAmount(t.amount || 0)
        })) : []
      }));
    }
    
    return {
      totalAmount: formatAmount(results.totalExpense || results.totalAmount || 0),
      averageAmount: formatAmount(results.averageExpense || results.averageAmount || 0),
      balanceList: balanceList,
      transferList: transferList,
      roundResults: formattedRoundResults,
      allRoundTransfers: results.allRoundTransfers || [],
      timestamp: results.timestamp || new Date().getTime()
    };
  };
  
  /**
   * 保存计算结果到全局
   * @param {Object} app - 小程序App实例
   * @returns {boolean} 是否保存成功
   */
  this.saveResultsToGlobal = function(app) {
    const results = this.getCalculationResults();
    
    if (!results || !results.success) {
      return false;
    }
    
    // 保存到app.globalData
    if (!app.globalData) {
      app.globalData = {};
    }
    
    app.globalData.calculationResults = results;
    
    // 如果有dataStore，也保存到数据存储
    if (app.dataStore) {
      app.dataStore.setCalculationResults(results);
    }
    
    return true;
  };
  
  /**
   * 从全局获取保存的结果
   * @param {Object} app - 小程序App实例
   * @returns {Object|null} 计算结果对象
   */
  this.getSavedResults = function(app) {
    if (app.globalData && app.globalData.calculationResults) {
      return app.globalData.calculationResults;
    }
    
    // 如果全局没有，尝试从dataStore获取
    if (app.dataStore) {
      return app.dataStore.getCalculationResults();
    }
    
    return null;
  };
  
  /**
   * 生成结果摘要
   * @param {Object} results - 计算结果
   * @returns {Object} 结果摘要
   */
  this.generateResultsSummary = function(results) {
    if (!results) {
      return null;
    }
    
    // 统计数据
    const totalParticipants = results.participantsCount || 0;
    const totalExpenses = results.expensesCount || 0;
    const totalAmount = results.totalExpense || results.totalAmount || 0;
    
    // 计算最大差额
    let maxPositive = 0;
    let maxNegative = 0;
    
    if (results.balances && results.balances.length > 0) {
      maxPositive = Math.max(...results.balances.map(b => b.balance).filter(b => b > 0));
      maxNegative = Math.min(...results.balances.map(b => b.balance).filter(b => b < 0));
    }
    
    return {
      totalParticipants,
      totalExpenses,
      totalAmount,
      averageAmount: results.averageExpense || results.averageAmount || 0,
      maxCredit: maxPositive,
      maxDebit: maxNegative,
      totalTransfers: results.transfers ? results.transfers.length : 0,
      timestamp: results.timestamp || new Date().getTime(),
      calculatedAt: new Date(results.timestamp || Date.now()).toLocaleString()
    };
  };
  
  /**
   * 导出结果为分享格式
   * @param {Object} results - 计算结果
   * @returns {Object} 适合分享的结果数据
   */
  this.getResultsForSharing = function(results) {
    if (!results) {
      return null;
    }
    
    const summary = this.generateResultsSummary(results);
    const formattedResults = this.formatResultsForDisplay(results);
    
    // 获取主要收款方和欠款方
    const topCreditors = formattedResults.balanceList
      .filter(b => b.balance > 0)
      .slice(0, 3);
    
    const topDebtors = formattedResults.balanceList
      .filter(b => b.balance < 0)
      .slice(0, 3);
    
    return {
      summary: summary,
      topCreditors: topCreditors,
      topDebtors: topDebtors,
      transferCount: formattedResults.transferList.length,
      // 生成分享文案
      shareText: this._generateShareText(summary, topCreditors, topDebtors)
    };
  };
  
  /**
   * 生成分享文案
   * @private
   * @param {Object} summary - 结果摘要
   * @param {Array} creditors - 主要收款方
   * @param {Array} debtors - 主要欠款方
   * @returns {string} 分享文案
   */
  this._generateShareText = function(summary, creditors, debtors) {
    let text = `我们${summary.totalParticipants}人共产生了${summary.totalExpenses}笔支出，总计¥${summary.totalAmount.toFixed(2)}！\n`;
    
    if (creditors.length > 0) {
      text += `\n收款最多的是：\n`;
      creditors.forEach(creditor => {
        text += `${creditor.name}：+¥${creditor.balance.toFixed(2)}\n`;
      });
    }
    
    if (debtors.length > 0) {
      text += `\n需要付款的是：\n`;
      debtors.forEach(debtor => {
        text += `${debtor.name}：¥${debtor.balance.toFixed(2)}\n`;
      });
    }
    
    text += `\n快来看看详细的收支明细吧！`;
    
    return text;
  };
  
  /**
   * 验证结果的准确性
   * @param {Object} results - 计算结果
   * @returns {Object} 验证结果
   */
  this.validateResults = function(results) {
    if (!results) {
      return { valid: false, error: '结果数据不存在' };
    }
    
    // 检查必要字段
    if (!results.balances || !Array.isArray(results.balances)) {
      return { valid: false, error: '缺少余额数据' };
    }
    
    if (!results.transfers || !Array.isArray(results.transfers)) {
      return { valid: false, error: '缺少转账数据' };
    }
    
    // 验证收支平衡
    const totalBalance = results.balances.reduce((sum, balance) => sum + balance.balance, 0);
    
    // 允许一定的精度误差
    const isBalanced = Math.abs(totalBalance) < 0.01;
    
    if (!isBalanced) {
      return { 
        valid: false, 
        error: `收支不平衡，差额为：${totalBalance.toFixed(2)}`,
        details: { totalBalance } 
      };
    }
    
    // 验证转账金额总和
    const totalTransfers = results.transfers.reduce((sum, transfer) => sum + transfer.amount, 0);
    const totalPositiveBalances = results.balances
      .filter(b => b.balance > 0)
      .reduce((sum, b) => sum + b.balance, 0);
    
    const isTransferBalanced = Math.abs(totalTransfers - totalPositiveBalances) < 0.01;
    
    if (!isTransferBalanced) {
      return { 
        valid: false, 
        error: '转账金额与收款总额不匹配',
        details: { totalTransfers, totalPositiveBalances } 
      };
    }
    
    return { valid: true, message: '结果验证通过' };
  };
  
  /**
   * 清空保存的结果
   * @param {Object} app - 小程序App实例
   * @returns {boolean} 是否清空成功
   */
  this.clearSavedResults = function(app) {
    try {
      // 清空全局数据
      if (app.globalData && app.globalData.calculationResults) {
        delete app.globalData.calculationResults;
      }
      
      // 清空存储数据
      if (app.dataStore) {
        app.dataStore.setCalculationResults(null);
      }
      
      return true;
    } catch (error) {
      console.error('清空结果失败:', error);
      return false;
    }
  };
};

module.exports = ResultManager;