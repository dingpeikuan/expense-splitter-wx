// pages/history/history.js
Page({
  data: {
    rounds: [],
    isLoading: false,
    errorMessage: '',
    
    // 页面切换动画
    pageTransitionClass: ''
  },

  // 生命周期函数--监听页面加载
  onLoad: function (options) {
    const app = getApp();
    this.setData({
      isLoading: true,
      errorMessage: ''
    });
    
    // 设置页面切换动画
    app.setPageTransition('forward');
    this.setData({
      pageTransitionClass: app.getPageTransitionClass()
    });
    
    // 获取轮次数据并展示
    this.loadHistoryData();
  },
  
  // 加载历史记录数据
  loadHistoryData: function() {
    const app = getApp();
    
    try {
      // 获取轮次管理器（优先使用增强版本）
      const roundManager = app.enhancedRoundManager || app.roundManager;
      
      // 获取所有历史记录
      let allRounds = [];
      if (roundManager.getRoundsList) {
        allRounds = roundManager.getRoundsList();
      } else if (roundManager.getRounds) {
        allRounds = roundManager.getRounds();
      } else {
        // 降级处理
        allRounds = app.globalData.rounds || [];
      }
      
      // 过滤掉空轮次或无效轮次
      allRounds = allRounds.filter(round => round && (round.expenses && round.expenses.length > 0));
      
      if (allRounds.length > 0) {
        const historyList = allRounds.map((round, index) => {
          try {
            // 基本信息
            const expenses = round.expenses || [];
            const participants = round.participants || [];
            
            // 计算总金额
            const totalAmount = expenses.reduce((sum, expense) => {
              const amount = parseFloat(expense.amount) || 0;
              return sum + amount;
            }, 0);
            
            // 计算人均金额
            const participantCount = participants.length || 1;
            const averageAmount = totalAmount / participantCount;
            
            // 创建参与者映射
            const participantMap = {};
            participants.forEach(p => {
              if (p && p.id) {
                participantMap[p.id] = p.name || `参与者${p.id}`;
              }
            });
            
            // 统计各参与者支出
            const participantExpenses = {};
            expenses.forEach(expense => {
              if (expense && expense.payer) {
                const amount = parseFloat(expense.amount) || 0;
                if (!participantExpenses[expense.payer]) {
                  participantExpenses[expense.payer] = 0;
                }
                participantExpenses[expense.payer] += amount;
              }
            });
            
            // 计算余额列表
            const balanceList = [];
            for (const [participantId, amount] of Object.entries(participantExpenses)) {
              const balance = amount - averageAmount;
              balanceList.push({
                participantId: participantId,
                participantName: participantMap[participantId] || `参与者${participantId}`,
                balance: balance
              });
            }
            
            // 格式化日期
            const formattedDate = this.formatDate(round.timestamp);
            
            return {
              id: round.id || `round_${index}`,
              name: round.name || `轮次 ${index + 1}`,
              timestamp: round.timestamp,
              formattedDate: formattedDate,
              totalAmount: totalAmount,
              averageAmount: averageAmount,
              balanceList: balanceList,
              transferList: round.transferList || [],
              expenses: expenses,
              participants: participants
            };
          } catch (roundError) {
            console.error(`处理轮次数据失败 (索引: ${index}):`, roundError);
            return {
              id: round.id || `round_${index}`,
              name: round.name || `轮次 ${index + 1}`,
              timestamp: round.timestamp,
              formattedDate: this.formatDate(round.timestamp),
              totalAmount: 0,
              averageAmount: 0,
              balanceList: [],
              transferList: [],
              error: true
            };
          }
        });
        
        this.setData({
          historyList: historyList,
          isLoading: false
        });
      } else {
        this.setData({
          historyList: [],
          isLoading: false
        });
      }
    } catch (error) {
      console.error('加载历史记录失败:', error);
      this.setData({
        isLoading: false,
        errorMessage: '加载历史记录失败，请重试',
        historyList: []
      });
    }
  },

  onShow: function () {
    // 每次显示页面时重新加载历史记录
    this.setData({ isLoading: true });
    this.loadHistory();
    
    // 设置页面切换动画
    const app = getApp();
    app.setPageTransition('forward');
    this.setData({
      pageTransitionClass: app.getPageTransitionClass()
    });
  },

  // 页面隐藏时设置返回动画
  onHide: function () {
    const app = getApp();
    app.setPageTransition('backward');
  },

  // 格式化日期
  formatDate: function(timestamp) {
    if (!timestamp) {
      return '';
    }
    
    try {
      const date = new Date(timestamp);
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      
      return `${year}-${month}-${day} ${hours}:${minutes}`;
    } catch (error) {
      console.error('日期格式化失败:', error);
      return '无效日期';
    }
  },
  
  // 加载历史记录
  loadHistory: function () {
    const app = getApp();
    const roundManager = app.roundManager;
    const calculationManager = app.calculationManager;
    
    try {
      // 获取所有轮次（排除当前轮次）
      const allRounds = roundManager.getRounds() || [];
      const currentRoundIndex = roundManager.getCurrentRound() || 0;
      
      // 为每个轮次计算统计信息并格式化
        const historyList = allRounds.map(function(round, index) {
          // 跳过当前轮次
          if (index === currentRoundIndex) {
            return null;
          }
          
          // 检查轮次数据完整性
          if (!round || !Array.isArray(round.expenses)) {
            console.warn('发现无效轮次数据:', index, round);
            return null;
          }
          
          try {
            // 计算总金额
            const totalAmount = round.expenses.reduce(function(sum, expense) { 
              return sum + (expense && typeof expense.amount === 'number' ? expense.amount : 0); 
            }, 0);
            
            // 获取参与者并构建名称映射
            const participants = round.participants || [];
            const participantNames = {};
            participants.forEach(function(p) {
              if (p && p.id) {
                participantNames[p.id] = p.name || p.id;
              }
            });
            
            // 计算每个参与者的支出
            const participantExpenses = {};
            round.expenses.forEach(function(expense) {
              if (expense && expense.payer && typeof expense.amount === 'number') {
                participantExpenses[expense.payer] = (participantExpenses[expense.payer] || 0) + expense.amount;
              }
            });
            
            // 计算人均金额
            const activeParticipants = participants.filter(function(p) { return p && p.active !== false; });
            const averageAmount = activeParticipants.length > 0 ? totalAmount / activeParticipants.length : 0;
            
            // 生成余额列表
            const balanceList = activeParticipants.map(function(p) {
              const paidAmount = participantExpenses[p.id] || 0;
              const balance = paidAmount - averageAmount;
              return {
                name: participantNames[p.id] || '未知',
                balance: balance
              };
            }).sort(function(a, b) { return b.balance - a.balance; });
            
            // 计算转账关系
            const transferList = calculationManager.calculateRoundPaymentRelations(balanceList);
            
            return {
              id: index,
              name: round.name || '轮次 ' + (index + 1),
              timestamp: round.timestamp || Date.now(),
              totalAmount: totalAmount,
              averageAmount: averageAmount,
              balanceList: balanceList,
              transferList: transferList,
              formattedDate: this.formatDate(round.timestamp || Date.now())
            };
          } catch (roundError) {
            console.error('处理单个轮次时出错:', index, roundError);
            return {
              id: index,
              name: round.name || '轮次 ' + (index + 1),
              timestamp: round.timestamp || Date.now(),
              totalAmount: 0,
              averageAmount: 0,
              balanceList: [],
              transferList: [],
              formattedDate: this.formatDate(round.timestamp || Date.now())
            };
          }
      }.bind(this)).filter(function(round) { return round !== null; }).reverse(); // 最新的记录显示在前面
      
      this.setData({
        rounds,
        isLoading: false,
        errorMessage: ''
      });
    } catch (error) {
      console.error('加载历史记录失败:', error);
      this.setData({
        isLoading: false,
        errorMessage: '加载历史记录失败，请重试'
      });
    }
  },

  // 格式化日期
  formatDate: function (timestamp) {
    const date = new Date(timestamp);
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0') + ' ' + String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
  },

  // 查看历史记录详情
  viewDetail: function (e) {
    const { id } = e.currentTarget.dataset;
    
    // 获取当前选中的历史记录
    const selectedRound = this.data.historyList ? this.data.historyList.find(round => round.id === id) : null;
    
    if (!selectedRound) {
      wx.showToast({
        title: '历史记录不存在',
        icon: 'none'
      });
      return;
    }
    
    try {
      // 保存临时历史数据到app中
      const app = getApp();
      
      // 准备完整的轮次数据
      app.tempViewRound = {
        totalExpense: selectedRound.totalAmount || 0,
        averageExpense: selectedRound.averageAmount || 0,
        participantBalances: selectedRound.balanceList || [],
        paymentRelations: selectedRound.transferList || [],
        name: selectedRound.name || '未命名轮次',
        timestamp: selectedRound.timestamp,
        formattedDate: selectedRound.formattedDate,
        // 保留原始字段以兼容不同版本
        totalAmount: selectedRound.totalAmount || 0,
        averageAmount: selectedRound.averageAmount || 0,
        balanceList: selectedRound.balanceList || [],
        transferList: selectedRound.transferList || [],
        // 保存完整数据用于计算
        expenses: selectedRound.expenses || [],
        participants: selectedRound.participants || []
      };
      
      // 跳转到结果页面
      wx.navigateTo({
        url: '/pages/result/result?viewHistory=true'
      });
    } catch (error) {
      console.error('准备历史记录详情失败:', error);
      wx.showToast({
        title: '加载详情失败',
        icon: 'none'
      });
    }
  },

  // 清空历史记录
  clearHistory: function() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有历史记录吗？此操作不可恢复。',
      success: (res) => {
        if (res.confirm) {
          const app = getApp();
          try {
            // 获取轮次管理器（优先使用增强版本）
            const roundManager = app.enhancedRoundManager || app.roundManager;
            
            // 调用轮次管理器清空数据
            let success = false;
            if (roundManager.clearAllRounds) {
              success = roundManager.clearAllRounds();
            } else if (roundManager.clearHistory) {
              // 降级处理 - 使用原有的清空方法
              success = roundManager.clearHistory();
            } else if (roundManager.clearAllData) {
              // 再次降级处理
              success = roundManager.clearAllData();
            }
            
            if (success !== false) { // 处理undefined返回值
              wx.showToast({
                title: '清空成功',
                icon: 'success'
              });
              // 重新加载页面数据
              this.loadHistoryData();
            } else {
              wx.showToast({
                title: '清空失败',
                icon: 'none'
              });
            }
          } catch (error) {
            console.error('清空历史记录失败:', error);
            wx.showToast({
              title: '清空失败，请重试',
              icon: 'none'
            });
          }
        }
      }
    });
  }
});