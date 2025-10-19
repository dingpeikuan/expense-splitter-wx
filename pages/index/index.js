// pages/index/index.js
Page({
  data: {
    // 参与者管理
    participantName: '',
    canAddParticipant: false,
    participants: [],
    
    // 费用管理
    expenseAmount: '',
    selectedPayerIndex: -1,
    selectedPayerName: '',
    expenses: [],
    
    // 轮次管理
    rounds: [],
    currentRoundIndex: 0,
    
    // 按钮状态
    canAddExpense: false,
    canCalculate: false,
    
    // 加载状态和错误处理
    isLoading: false,
    errorMessage: '',
    

  },

  onLoad: function (options) {
    // 页面加载时初始化数据
    this.setData({ isLoading: true });
    this.refreshData();
    

  },

  onShow: function () {
    // 页面显示时刷新数据
    this.setData({ isLoading: true });
    this.refreshData();
    
    // 页面显示时的逻辑 - 无需过渡动画
  },

  // 页面隐藏时设置返回动画
  onHide: function () {
    const app = getApp();
    app.setPageTransition('backward');
  },

  // 刷新数据
  refreshData: function() {
    const app = getApp();
    const dataManager = app.dataManager;
    const participantManager = app.participantManager;
    const expenseManager = app.expenseManager;
    const roundManager = app.roundManager;
    
    try {
      // 获取所有数据
      const participants = participantManager.getAllParticipants();
      const rounds = roundManager.getRounds();
      const currentRoundIndex = roundManager.getCurrentRoundIndex();
      const expenses = expenseManager.getExpenses();
      
      // 设置页面数据
      this.setData({
        participants: participants,
        rounds: rounds,
        currentRoundIndex: currentRoundIndex,
        selectedPayerName: participants.length > 0 && this.data.selectedPayerIndex >= 0 ? participants[this.data.selectedPayerIndex]?.name : '',
        expenses: expenses.map(function(expense) {
          const payer = participants.find(function(p) { return p.id === expense.payerId; });
          // 确保amount是有效的数字，使用更严格的转换方式
          let amount = 0;
          try {
            // 尝试转换不同类型的输入
            const parsed = parseFloat(expense.amount);
            amount = isNaN(parsed) ? 0 : parsed;
          } catch (e) {
            amount = 0;
          }
          // 预先格式化金额字符串，避免在WXML中直接使用toFixed()
          const formattedAmount = amount.toFixed(2);
          return {
            id: expense.id,
            amount: amount,
            formattedAmount: formattedAmount,
            payerId: expense.payerId,
            payerName: payer ? payer.name : '未知'
          };
        }),
        isLoading: false,
        errorMessage: '',
        canAddParticipant: this.data.participantName.trim() !== ''
      });
      
      // 更新按钮状态
      this.updateButtonStates();
    } catch (error) {
      console.error('数据加载失败:', error);
      this.setData({
        isLoading: false,
        errorMessage: '数据加载失败，请重试'
      });
    }
  },

  // 参与者输入
  onParticipantNameInput: function (e) {
    const value = e.detail.value;
    this.setData({
      participantName: value,
      canAddParticipant: value.trim() !== ''
    });
  },



  // 费用金额输入
  onExpenseAmountInput: function (e) {
    this.setData({
      expenseAmount: e.detail.value
    });
    this.updateButtonStates();
  },

  // 支付人选择
  onPayerChange: function (e) {
    const index = e.detail.value;
    this.setData({
      selectedPayerIndex: index,
      selectedPayerName: this.data.participants[index]?.name
    });
    this.updateButtonStates();
  },

  // 添加参与者
  addParticipant: function () {
    const { participantName } = this.data;
    const app = getApp();
    const participantManager = app.participantManager;
    
    if (!participantName.trim()) {
      wx.showToast({
        title: '请输入参与者姓名',
        icon: 'none'
      });
      return;
    }
    
    if (participantManager.addParticipant(participantName.trim())) {
      this.refreshData();
      this.setData({
        participantName: ''
      });
      wx.showToast({
        title: '添加成功'
      });
    } else {
      wx.showToast({
        title: '参与者已存在',
        icon: 'none'
      });
    }
  },
  
  // 删除参与者
  removeParticipant: function (e) {
    const { id } = e.currentTarget.dataset;
    const app = getApp();
    const participantManager = app.participantManager;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除该参与者吗？',
      success: (res) => {
        if (res.confirm) {
          if (participantManager.removeParticipant(id)) {
            this.refreshData();
            wx.showToast({
              title: '删除成功'
            });
          } else {
            wx.showToast({
              title: '删除失败',
              icon: 'none'
            });
          }
        }
      }
    });
  },

  // 删除当前轮次数据
  deleteCurrentRound: function() {
    const app = getApp();
    const roundManager = app.roundManager;
    
    if (this.data.rounds.length <= 1) {
      wx.showToast({
        title: '至少保留一个轮次',
        icon: 'none'
      });
      return;
    }
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除当前轮次数据吗？',
      success: (res) => {
        if (res.confirm) {
          // 获取当前轮次的ID并传递给removeRound方法
          const currentRoundId = this.data.rounds[this.data.currentRoundIndex].id;
          roundManager.removeRound(currentRoundId);
          this.refreshData();
          wx.showToast({
            title: '删除成功'
          });
        }
      }
    });
  },

  // 重置所有轮次数据
  resetRoundData: function() {
    wx.showModal({
      title: '确认重置',
      content: '确定要重置所有轮次数据吗？',
      success: (res) => {
        if (res.confirm) {
          const app = getApp();
          const roundManager = app.roundManager;
          roundManager.resetAllRounds();
          this.refreshData();
          wx.showToast({
            title: '重置成功'
          });
        }
      }
    });
  },

  // 保存计算结果（截图功能）
  takeScreenshot: function() {
    // 由于小程序环境限制，这里使用简单的提示
    wx.showModal({
      title: '提示',
      content: '请使用手机系统截屏功能保存结果页面',
      showCancel: false
    });
  },

  // 更新按钮状态
  updateButtonStates: function() {
    const { participants, expenseAmount, selectedPayerName } = this.data;
    
    // 判断是否可以添加费用
    const canAddExpense = participants.length > 0 && 
                          selectedPayerName &&
                          expenseAmount.trim() !== '' && 
                          !isNaN(Number(expenseAmount)) && 
                          Number(expenseAmount) >= 0;
    
    // 判断是否可以计算
    const canCalculate = participants.length >= 2 && this.data.expenses.length > 0;
    
    this.setData({
      canAddExpense: canAddExpense,
      canCalculate: canCalculate
    });
  },

  // 添加费用
  addExpense: function() {
    const { expenseAmount, participants, selectedPayerIndex } = this.data;
    
    if (!this.data.canAddExpense) return;
    
    const app = getApp();
    const expenseManager = app.expenseManager;
    const participantManager = app.participantManager;
    
    const payer = participants[selectedPayerIndex];
    if (!payer) {
      wx.showToast({
        title: '请选择有效的支付人',
        icon: 'none'
      });
      return;
    }
    
    // 以对象形式传递参数给expenseManager.addExpense
    const expenseData = {
      name: '费用', // 默认名称
      amount: Number(expenseAmount),
      payerId: payer.id
    };
    
    const result = expenseManager.addExpense(expenseData);
    
    // 检查是否有重复支付人的错误
    if (result && result.error === 'duplicate_payer') {
      wx.showToast({
        title: '该轮次中已存在该支付人的费用记录，请删除后再添加',
        icon: 'none',
        duration: 2000
      });
    } else if (result) {
      // 添加成功
      this.refreshData();
      this.setData({
        expenseAmount: '',
        selectedPayerIndex: -1,
        selectedPayerName: ''
      });
      wx.showToast({
        title: '添加成功'
      });
    } else {
      // 其他错误
      wx.showToast({
        title: '添加失败',
        icon: 'none'
      });
    }
  },

  // 删除费用
  deleteExpense: function(e) {
    const { id } = e.currentTarget.dataset;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条费用记录吗？',
      success: (res) => {
        if (res.confirm) {
          const app = getApp();
          const expenseManager = app.expenseManager;
          
          if (expenseManager.removeExpense(id)) {
            this.refreshData();
            wx.showToast({
              title: '删除成功'
            });
          } else {
            wx.showToast({
              title: '删除失败',
              icon: 'none'
            });
          }
        }
      }
    });
  },

  // 切换轮次
  onRoundChange: function(e) {
    const index = e.detail.value;
    const app = getApp();
    const roundManager = app.roundManager;
    
    roundManager.switchRound(index);
    this.refreshData();
    
    // 获取实际切换到的轮次信息
    const currentRound = roundManager.getCurrentRound();
    wx.showToast({
      title: `已切换到${currentRound.name}`
    });
  },

  // 添加新轮次
  addRound: function() {
    const app = getApp();
    const roundManager = app.roundManager;
    
    roundManager.addRound();
    this.refreshData();
    wx.showToast({
      title: '新轮次创建成功'
    });
  },

  // 支付人选择变化
  onPayerChange: function(e) {
    const { participants } = this.data;
    const index = e.detail.value;
    
    if (participants.length > 0 && index >= 0 && index < participants.length) {
      this.setData({
        selectedPayerIndex: index,
        selectedPayerName: participants[index].name
      });
    } else {
      this.setData({
        selectedPayerIndex: -1,
        selectedPayerName: ''
      });
    }
    this.updateButtonStates();
  },

  // 重置所有数据
  reset: function() {
    wx.showModal({
      title: '确认重置',
      content: '确定要重置所有数据吗？这将清除所有参与者记录和轮次数据。',
      success: (res) => {
        if (res.confirm) {
          const app = getApp();
          const dataManager = app.dataManager;
          
          dataManager.clearAllData();
          this.refreshData();
          wx.showToast({
            title: '重置成功'
          });
        }
      }
    });
  },

  // 开始计算分摊
  startCalculation: function() {
    if (!this.data.canCalculate) {
      wx.showToast({
        title: '请添加参与者和费用',
        icon: 'none'
      });
      return;
    }
    
    const app = getApp();
    
    // 使用ResultManager保存计算结果
    const calculationResults = app.resultManager.saveResultsToGlobal(app);
    
    if (!calculationResults) {
      wx.showToast({
        title: '计算结果为空',
        icon: 'none'
      });
      return;
    }
    
    // 跳转到结果页面
    wx.navigateTo({
      url: '/pages/result/result'
    });
  },

  // 保存计算结果
  saveCalculationResult: function() {
    // 调用截图功能
    this.takeScreenshot();
  }
});