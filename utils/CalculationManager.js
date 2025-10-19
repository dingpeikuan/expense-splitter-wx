/**
 * 计算管理器模块
 * 负责处理费用计算和分摊逻辑
 */

/**
 * 计算管理器类
 */
const CalculationManager = function(dataManager) {
  this.dataManager = dataManager;
  
  /**
   * 计算费用分摊结果
   * @returns {Object} 计算结果对象
   */
  this.calculate = function() {
    // 获取所有参与者和轮次数据
    const participants = this.dataManager.getAllParticipants();
    const rounds = this.dataManager.getRounds();
    
    if (!participants || participants.length === 0) {
      return null;
    }
    
    // 初始化所有参与者的数据
    const participantData = participants.map(p => ({
      id: p.id,
      name: p.name,
      totalPaid: 0, // 总支出
      totalOwed: 0, // 总应付
      balance: 0 // 最终差额
    }));
    
    let totalExpenses = 0;
    let roundResults = []; // 存储每轮的计算结果
    let allRoundTransfers = []; // 存储所有轮次的转账关系
    
    // 按轮次计算 - 确保rounds是数组
    if (rounds && Array.isArray(rounds)) {
      rounds.forEach((round, roundIndex) => {
        if (!round || !round.expenses || !Array.isArray(round.expenses)) return;
      
        // 过滤出有效的费用记录
        const validExpenses = round.expenses.filter(expense => 
          expense && typeof expense.amount === 'number' && expense.payerId
        );
        
        // 如果本轮次没有费用记录，不参与计算
        if (validExpenses.length === 0) return;
        
        // 获取当前轮次的所有参与者ID集合
        const roundParticipantIds = new Set();
        validExpenses.forEach(expense => {
          // 添加支付者
          if (expense.payerId) {
            roundParticipantIds.add(expense.payerId);
          }
          
          // 添加分摊者
          if (expense.isShared && expense.participants && Array.isArray(expense.participants)) {
            expense.participants.forEach(pId => roundParticipantIds.add(pId));
          }
        });
        
        // 如果本轮次没有参与者，则跳过
        if (roundParticipantIds.size === 0) return;
        
        // 计算当前轮次的总费用
        const roundTotalExpense = validExpenses.reduce((sum, expense) => sum + expense.amount, 0);
        totalExpenses += roundTotalExpense;
        
        // 为当前轮次创建参与者数据
        const roundParticipants = [];
        roundParticipantIds.forEach(pId => {
          // 查找该参与者是否在全局参与者列表中
          const globalParticipant = participantData.find(p => p.id === pId);
          if (globalParticipant) {
            roundParticipants.push({
              id: pId,
              name: globalParticipant.name,
              totalPaid: 0, // 本轮支出
              totalOwed: 0, // 本轮应付
              balance: 0 // 本轮差额
            });
          }
        });
      
        // 记录当前轮次每个付款人的支出
        validExpenses.forEach(expense => {
          if (expense.payerId) {
            // 更新全局参与者的支出
            const participant = participantData.find(p => p.id === expense.payerId);
            if (participant) {
              participant.totalPaid += expense.amount;
            }
            
            // 更新本轮参与者的支出
            const roundParticipant = roundParticipants.find(p => p.id === expense.payerId);
            if (roundParticipant) {
              roundParticipant.totalPaid += expense.amount;
            }
          }
        });
      
        // 计算每个支出的分摊金额并更新应付金额
        validExpenses.forEach(expense => {
          if (expense.isShared) {
            // 计算分摊人数
            const sharedParticipants = expense.participants && expense.participants.length > 0 
              ? expense.participants 
              : Array.from(roundParticipantIds);
            
            const splitAmount = expense.amount / sharedParticipants.length;
            
            // 更新每个分摊参与者的应付金额
            sharedParticipants.forEach(participantId => {
              // 更新全局参与者的应付
              const participant = participantData.find(p => p.id === participantId);
              if (participant) {
                participant.totalOwed += splitAmount;
              }
              
              // 更新本轮参与者的应付
              const roundParticipant = roundParticipants.find(p => p.id === participantId);
              if (roundParticipant) {
                roundParticipant.totalOwed += splitAmount;
              }
            });
          } else {
            // 非分摊支出，只有支付者自己承担
            if (expense.payerId) {
              // 更新全局参与者的应付
              const participant = participantData.find(p => p.id === expense.payerId);
              if (participant) {
                participant.totalOwed += expense.amount;
              }
              
              // 更新本轮参与者的应付
              const roundParticipant = roundParticipants.find(p => p.id === expense.payerId);
              if (roundParticipant) {
                roundParticipant.totalOwed += expense.amount;
              }
            }
          }
        });
      
        // 计算当前轮次中每个参与者的差额
        roundParticipants.forEach(roundParticipant => {
          // 计算本轮次的差额：实际支出 - 应该支出的金额
          roundParticipant.balance = roundParticipant.totalPaid - roundParticipant.totalOwed;
          // 确保浮点数精度问题不会导致显示错误
          roundParticipant.balance = Math.round(roundParticipant.balance * 100) / 100;
        });
      
        // 计算本轮次的支付关系
        const roundTransfers = this.calculateRoundPaymentRelations(roundParticipants, roundIndex + 1);
      
        // 保存本轮次的结果
        roundResults.push({
          id: round.id,
          name: round.name || `第${roundIndex + 1}轮`,
          roundIndex: roundIndex + 1,
          totalExpense: roundTotalExpense,
          participants: roundParticipants,
          transfers: roundTransfers
        });
      
        // 将本轮次的转账关系添加到总列表中
        allRoundTransfers = allRoundTransfers.concat(roundTransfers);
      });
    }
    
    // 计算全局参与者的最终余额
    participantData.forEach(participant => {
      // 计算最终差额：实际支付总额 - 总应付金额
      participant.balance = participant.totalPaid - participant.totalOwed;
      
      // 确保浮点数精度问题不会导致显示错误
      participant.balance = Math.round(participant.balance * 100) / 100;
    });

    // 计算全局平均费用用于展示
    const averageExpense = participants.length > 0 ? totalExpenses / participants.length : 0;
    
    // 计算全局转账建议（合并所有轮次的差额）
    const globalTransfers = this.calculateTransfers(participantData);

    return {
      success: true,
      participants: participantData,
      totalExpense: totalExpenses,
      averageExpense: averageExpense,
      roundResults: roundResults,
      allRoundTransfers: allRoundTransfers,
      globalTransfers: globalTransfers,
      timestamp: new Date().getTime(),
      participantsCount: participants.length,
      roundsCount: roundResults.length
    };
  };
  
  /**
   * 计算单轮支付关系
   * @param {Array} participants - 参与者数组
   * @param {number} roundNumber - 轮次编号
   * @returns {Array} 转账关系数组
   */
  this.calculateRoundPaymentRelations = function(participants, roundNumber) {
    // 复制参与者数据，避免修改原始数据
    const participantsCopy = participants.map(p => ({ ...p }));
    
    const payers = [];
    const receivers = [];

    participantsCopy.forEach(p => {
      // 应用四舍五入到两位小数
      const roundedBalance = Math.round(p.balance * 100) / 100;
      
      if (roundedBalance > 0.01) { // 考虑浮点数精度，使用0.01作为阈值
        // 余额为正，表示该参与者多付了钱，应该收钱
        receivers.push({ ...p, remaining: roundedBalance });
      } else if (roundedBalance < -0.01) { // 考虑浮点数精度
        // 余额为负，表示该参与者少付了钱，应该付钱
        payers.push({ ...p, remaining: -roundedBalance });
      }
    });

    const transfers = [];

    // 使用贪心算法优化支付关系计算，减少转账次数
    let i = 0;
    let j = 0;
    
    while (i < payers.length && j < receivers.length) {
      const payer = payers[i];
      const receiver = receivers[j];
      
      if (payer.remaining <= 0.01 || receiver.remaining <= 0.01) {
        // 跳过已经完成支付的用户
        if (payer.remaining <= 0.01) i++;
        if (receiver.remaining <= 0.01) j++;
        continue;
      }
      
      const transferAmount = Math.min(payer.remaining, receiver.remaining);
      
      // 确保金额为正数且有意义
      if (transferAmount > 0.01) {
        // 四舍五入到两位小数
        const roundedAmount = Math.round(transferAmount * 100) / 100;
        
        transfers.push({
          id: Date.now().toString() + Math.floor(Math.random() * 1000),
          from: payer.name,
          fromId: payer.id,
          to: receiver.name,
          toId: receiver.id,
          amount: roundedAmount,
          roundNumber: roundNumber
        });
        
        payer.remaining = Math.round((payer.remaining - roundedAmount) * 100) / 100;
        receiver.remaining = Math.round((receiver.remaining - roundedAmount) * 100) / 100;
      }
    }

    return transfers;
  };
  
  /**
   * 计算转账建议（合并所有轮次）
   * @param {Array} participants - 参与者数组
   * @returns {Array} 转账记录数组
   */
  this.calculateTransfers = function(participants) {
    const payers = [];
    const receivers = [];

    participants.forEach(p => {
      if (p.balance > 0.01) { // 考虑浮点数精度，使用0.01作为阈值
        // 余额为正，表示该参与者多付了钱，应该收钱
        receivers.push({ ...p, remaining: p.balance });
      } else if (p.balance < -0.01) { // 考虑浮点数精度
        // 余额为负，表示该参与者少付了钱，应该付钱
        payers.push({ ...p, remaining: -p.balance });
      }
    });

    const transfers = [];

    // 优化的支付关系计算算法
    // 使用贪心算法减少转账次数：让每个付款人尽可能地偿还给收款人
    let i = 0;
    let j = 0;
    
    while (i < payers.length && j < receivers.length) {
      const payer = payers[i];
      const receiver = receivers[j];
      
      if (payer.remaining <= 0.01 || receiver.remaining <= 0.01) {
        // 跳过已经完成支付的用户
        if (payer.remaining <= 0.01) i++;
        if (receiver.remaining <= 0.01) j++;
        continue;
      }
      
      const transferAmount = Math.min(payer.remaining, receiver.remaining);
      
      // 确保金额为正数且有意义
      if (transferAmount > 0.01) {
        // 四舍五入到两位小数
        const roundedAmount = Math.round(transferAmount * 100) / 100;
        
        transfers.push({
          id: Date.now().toString() + Math.floor(Math.random() * 1000),
          from: payer.name,
          fromId: payer.id,
          to: receiver.name,
          toId: receiver.id,
          amount: roundedAmount
        });
        
        payer.remaining = Math.round((payer.remaining - roundedAmount) * 100) / 100;
        receiver.remaining = Math.round((receiver.remaining - roundedAmount) * 100) / 100;
      }
    }

    return transfers;
  };
  
  /**
   * 计算轮次支付关系（旧方法，已弃用）
   * @param {Object} roundData - 轮次数据
   * @returns {Object} 支付关系数据
   */
  this._calculateRoundPaymentRelationsOld = function(roundData) {
    if (!roundData || !roundData.expenses || !roundData.participants) {
      return null;
    }
    
    const participants = roundData.participants;
    const expenses = roundData.expenses;
    
    // 创建参与者映射
    const participantMap = {};
    participants.forEach(p => {
      participantMap[p.id] = p;
    });
    
    // 计算每个参与者的支出和应付
    const paymentRelations = {};
    participants.forEach(participant => {
      paymentRelations[participant.id] = {
        participant: participant,
        paid: 0,
        owed: 0,
        expenses: []
      };
    });
    
    // 处理每个支出
    expenses.forEach(expense => {
      // 添加到支付者的支出列表
      if (paymentRelations[expense.payerId]) {
        paymentRelations[expense.payerId].paid += expense.amount;
        paymentRelations[expense.payerId].expenses.push(expense);
      }
      
      // 计算应付金额
      if (expense.isShared) {
        const sharedParticipants = expense.participants && expense.participants.length > 0 
          ? expense.participants 
          : participants.map(p => p.id);
        
        const splitAmount = expense.amount / sharedParticipants.length;
        
        sharedParticipants.forEach(participantId => {
          if (paymentRelations[participantId]) {
            paymentRelations[participantId].owed += splitAmount;
          }
        });
      } else {
        // 非分摊支出只有支付者应付
        if (paymentRelations[expense.payerId]) {
          paymentRelations[expense.payerId].owed += expense.amount;
        }
      }
    });
    
    return paymentRelations;
  };
  
  /**
   * 渲染计算结果
   * @param {Object} calculationResult - 计算结果
   * @returns {Object} 格式化后的计算结果
   */
  this.renderResults = function(calculationResult) {
    if (!calculationResult) {
      return null;
    }
    
    // 按余额排序参与者
    const sortedBalances = [...calculationResult.balances].sort((a, b) => b.balance - a.balance);
    
    // 格式化金额显示
    const formatAmount = (amount) => {
      return parseFloat(amount).toFixed(2);
    };
    
    // 分类余额（收款方和欠款方）
    const creditors = sortedBalances.filter(b => b.balance > 0);
    const debtors = sortedBalances.filter(b => b.balance < 0);
    const neutral = sortedBalances.filter(b => b.balance === 0);
    
    return {
      ...calculationResult,
      balances: sortedBalances,
      creditors,
      debtors,
      neutral,
      formattedTotalExpense: formatAmount(calculationResult.totalExpense),
      formattedAverageExpense: formatAmount(calculationResult.averageExpense),
      formattedBalances: sortedBalances.map(b => ({
        ...b,
        formattedBalance: formatAmount(b.balance),
        formattedTotalPaid: formatAmount(b.totalPaid),
        formattedTotalOwed: formatAmount(b.totalOwed)
      })),
      formattedTransfers: calculationResult.transfers.map(t => ({
        ...t,
        formattedAmount: formatAmount(t.amount)
      }))
    };
  };
  
  /**
   * 计算单个参与者的详细统计信息
   * @param {string} participantId - 参与者ID
   * @returns {Object|null} 参与者统计信息
   */
  this.calculateParticipantStatistics = function(participantId) {
    const calculationResult = this.calculate();
    if (!calculationResult) {
      return null;
    }
    
    const participantBalance = calculationResult.balances.find(b => b.id === participantId);
    if (!participantBalance) {
      return null;
    }
    
    // 计算参与者的贡献百分比
    const contributionPercentage = calculationResult.totalExpense > 0 
      ? (participantBalance.totalPaid / calculationResult.totalExpense) * 100 
      : 0;
    
    // 计算收支差额
    const difference = participantBalance.totalPaid - participantBalance.totalOwed;
    
    return {
      participant: participantBalance,
      contributionPercentage: parseFloat(contributionPercentage.toFixed(2)),
      difference: parseFloat(difference.toFixed(2)),
      isNetPayer: difference > 0,
      isNetReceiver: difference < 0,
      isBalanced: difference === 0
    };
  };
  
  /**
   * 获取计算结果的摘要信息
   * @param {Object} calculationResult - 计算结果
   * @returns {Object} 摘要信息
   */
  this.getResultSummary = function(calculationResult) {
    if (!calculationResult) {
      return null;
    }
    
    const totalCredits = calculationResult.balances
      .filter(b => b.balance > 0)
      .reduce((sum, b) => sum + b.balance, 0);
    
    const totalDebits = calculationResult.balances
      .filter(b => b.balance < 0)
      .reduce((sum, b) => sum + Math.abs(b.balance), 0);
    
    const maxBalance = calculationResult.balances
      .reduce((max, b) => Math.max(max, b.balance), 0);
    
    const minBalance = calculationResult.balances
      .reduce((min, b) => Math.min(min, b.balance), 0);
    
    return {
      totalParticipants: calculationResult.participantsCount,
      totalExpenses: calculationResult.roundsCount,
      totalAmount: calculationResult.totalExpense,
      averageAmount: calculationResult.averageExpense,
      totalTransfers: calculationResult.transfers ? calculationResult.transfers.length : 0,
      totalCredits: totalCredits,
      totalDebits: totalDebits,
      maxBalance: maxBalance,
      minBalance: minBalance,
      imbalanceRange: maxBalance - minBalance
    };
  };
};

module.exports = CalculationManager;