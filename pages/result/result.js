// pages/result/result.js
Page({
  data: {
    // 计算结果数据
    totalAmount: 0,
    averageAmount: 0,
    participants: [],
    expenses: [],
    balanceList: [],
    transferList: [],
    
    // 显示控制
    showDetails: false,
    isLoading: false,
    errorMessage: '',
    
    // Canvas尺寸
    canvasWidth: 300,
    canvasHeight: 500
    
  
  },

  // 生命周期函数--监听页面加载
  onLoad: function (options) {
    const app = getApp();
    this.setData({
      isLoading: true,
      errorMessage: '',
      isViewHistory: options && options.viewHistory === 'true'
    });
    
    // 开始计算结果
    this.loadAndCalculateResult();
  },



  // 加载并计算结果
  loadAndCalculateResult: function() {
    const app = getApp();
    
    try {
      let results = null;
      
      // 检查是查看历史记录还是实时计算
      if (this.data.isViewHistory && app.tempViewRound) {
        // 使用历史记录数据
        results = app.tempViewRound;
        console.log('使用历史记录数据:', results);
      } else {
        // 首先尝试使用calculationManager重新计算，确保获取最新结果
        if (app.calculationManager && !this.data.isViewHistory) {
          console.log('使用calculationManager重新计算结果...');
          results = app.calculationManager.calculate();
          
          // 如果计算成功，保存到全局数据
          if (results && (results.success || Object.keys(results).length > 0)) {
            app.globalData.calculationResults = results;
          }
        } 
        
        // 尝试使用resultManager获取和格式化结果
        if (app.resultManager) {
          if (!results && app.resultManager.getSavedResults) {
            results = app.resultManager.getSavedResults(app);
            console.log('使用resultManager获取结果:', results);
          }
          
          // 使用ResultManager格式化结果
          if (results && app.resultManager.formatResultsForDisplay) {
            console.log('使用resultManager格式化结果...');
            results = app.resultManager.formatResultsForDisplay(results);
          }
        }
        
        // 最后尝试从全局数据获取
        if (!results && app.globalData && app.globalData.calculationResults) {
          results = app.globalData.calculationResults;
          console.log('使用全局数据中的计算结果:', results);
        }
      }
      
      if (!results) {
        throw new Error('没有找到计算结果或计算失败');
      }
      
      // 处理结果数据
      const processedData = this.processResultsData(results, app);
      
      console.log('处理后的结果数据:', {
        totalAmount: processedData.totalAmount,
        averageAmount: processedData.averageAmount,
        balanceListLength: processedData.balanceList.length,
        transferListLength: processedData.transferList.length,
        roundResultsCount: processedData.roundResults.length
      });
      
      // 更新页面数据，包含轮次结果
      this.setData({
        totalAmount: processedData.totalAmount,
        averageAmount: processedData.averageAmount,
        participants: processedData.participants,
        balanceList: processedData.balanceList,
        transferList: processedData.transferList,
        roundResults: processedData.roundResults,
        isLoading: false,
        errorMessage: ''
      });
      
      // 如果是历史记录查看，显示轮次名称
      if (this.data.isViewHistory && results.name) {
        wx.setNavigationBarTitle({
          title: `历史记录 - ${results.name}`
        });
      }
      
      // 保存到本地缓存
      wx.setStorageSync('currentResult', processedData);
    } catch (error) {
      console.error('计算结果失败:', error);
      this.setData({
        isLoading: false,
        errorMessage: '加载结果失败: ' + (error.message || '未知错误'),
        totalAmount: 0,
        averageAmount: 0,
        balanceList: [],
        transferList: [],
        roundResults: []
      });
    }
  },
  
  // 处理结果数据
  processResultsData: function(results, app) {
    // 确保结果数据有效
    if (!results) {
      return {
        totalAmount: 0,
        averageAmount: 0,
        participants: [],
        balanceList: [],
        transferList: [],
        roundResults: []
      };
    }
    
    // 获取参与者数据（用于显示）
    const participants = app.participantManager && app.participantManager.getAllParticipants ? 
      app.participantManager.getAllParticipants() : [];
    
    // 创建参与者名称映射
    const participantMap = {};
    participants.forEach(p => {
      if (p && p.id) {
        participantMap[p.id] = p.name || `参与者${p.id}`;
      }
    });
    
    // 格式化金额，保留两位小数
    const formatAmount = (amount) => {
      return parseFloat(parseFloat(amount || 0).toFixed(2));
    };
    
    const totalAmount = formatAmount(results.totalExpense || results.totalAmount || 0);
    const averageAmount = formatAmount(results.averageExpense || results.averageAmount || 0);
    
    // 处理余额列表 - 优先使用results.balances，然后是其他可能的字段
    let balanceList = [];
    if (results.balances && Array.isArray(results.balances)) {
      balanceList = results.balances.map(item => ({
        id: item.id,
        name: item.name,
        totalPaid: formatAmount(item.totalPaid),
        totalOwed: formatAmount(item.totalOwed),
        balance: formatAmount(item.balance)
      }));
    } else if (results.participants && Array.isArray(results.participants)) {
      // 尝试从participants字段获取
      balanceList = results.participants.map(item => ({
        id: item.id || item.name,
        name: item.name || participantMap[item.id] || `参与者${item.id || Math.random().toString(36).substr(2, 9)}`,
        balance: formatAmount(item.balance || item.difference || 0)
      }));
    } else if (results.participantBalances && Array.isArray(results.participantBalances)) {
      balanceList = results.participantBalances;
    } else if (results.balanceList && Array.isArray(results.balanceList)) {
      balanceList = results.balanceList;
    } else {
      // 作为最后的选项，尝试重新计算
      balanceList = this.calculateBalanceList(results, app);
    }
    
    // 最终格式化余额列表，确保字段与WXML模板匹配
    const formattedBalanceList = balanceList.map(item => {
      const participantName = item.name || 
                             item.participantName || 
                             participantMap[item.id || item.participantId] || 
                             `参与者${item.id || Math.random().toString(36).substr(2, 9)}`;
      
      return {
        id: item.id || item.participantId,
        name: participantName,
        balance: formatAmount(item.balance || 0)
      };
    }).filter(item => Math.abs(item.balance) > 0.01); // 过滤掉余额为0的项（考虑浮点数精度）
    
    // 处理转账列表 - 优先使用results.transfers，然后是其他可能的字段
    let transferList = [];
    if (results.transfers && Array.isArray(results.transfers)) {
      transferList = results.transfers.map(item => ({
        from: item.from || item.fromName,
        to: item.to || item.toName,
        amount: formatAmount(item.amount)
      }));
    } else if (results.allRoundRelations && Array.isArray(results.allRoundRelations)) {
      transferList = results.allRoundRelations.map(item => ({
        from: item.from,
        to: item.to,
        amount: formatAmount(item.amount)
      }));
    } else if (results.paymentRelations && Array.isArray(results.paymentRelations)) {
      transferList = results.paymentRelations;
    } else if (results.transferList && Array.isArray(results.transferList)) {
      transferList = results.transferList;
    } else {
      // 如果没有现成的转账列表，尝试从余额列表计算
      transferList = this.calculateTransferList(formattedBalanceList);
    }
    
    // 最终格式化转账列表，确保字段与WXML模板匹配
    const formattedTransferList = transferList.map(item => {
      return {
        from: item.from || item.fromName || '未知付款人',
        to: item.to || item.toName || '未知收款人',
        amount: formatAmount(item.amount || 0)
      };
    }).filter(item => item.amount > 0.01); // 过滤掉金额为0或负数的项（考虑浮点数精度）
    
    // 处理轮次结果
    let roundResults = [];
    if (results.roundResults && Array.isArray(results.roundResults)) {
      roundResults = results.roundResults.map(round => ({
        ...round,
        totalExpense: formatAmount(round.totalExpense || round.totalAmount || 0),
        averageExpense: formatAmount(round.averageExpense || round.averageAmount || 0),
        participants: round.participants ? round.participants.map(p => ({
          ...p,
          totalPaid: formatAmount(p.totalPaid || 0),
          totalOwed: formatAmount(p.totalOwed || 0),
          balance: formatAmount(p.balance || 0)
        })) : [],
        transfers: round.transfers ? round.transfers.map(t => ({
          ...t,
          amount: formatAmount(t.amount || 0)
        })) : []
      }));
    }
    
    return {
      totalAmount: totalAmount,
      averageAmount: averageAmount,
      participants: participants,
      balanceList: formattedBalanceList,
      transferList: formattedTransferList,
      roundResults: roundResults,
      allRoundTransfers: results.allRoundTransfers || []
    };
  },
  
  // 计算余额列表
  calculateBalanceList: function(results, app) {
    try {
      // 如果有参与者和支出数据，可以尝试重新计算
      const participants = results.participants || (app.participantManager ? app.participantManager.getAllParticipants() : []);
      const expenses = results.expenses || [];
      
      if (participants.length > 0 && expenses.length > 0) {
        // 计算总金额
        const totalAmount = expenses.reduce((sum, expense) => {
          const amount = parseFloat(expense.amount) || 0;
          return sum + amount;
        }, 0);
        
        // 计算人均金额
        const averageAmount = totalAmount / participants.length;
        
        // 统计各参与者支出
        const participantExpenses = {};
        expenses.forEach(expense => {
          const payerId = expense.payerId || expense.payer;
          if (payerId) {
            const amount = parseFloat(expense.amount) || 0;
            if (!participantExpenses[payerId]) {
              participantExpenses[payerId] = 0;
            }
            participantExpenses[payerId] += amount;
          }
        });
        
        // 创建参与者名称映射
        const participantMap = {};
        participants.forEach(p => {
          if (p && p.id) {
            participantMap[p.id] = p.name || `参与者${p.id}`;
          }
        });
        
        // 生成余额列表
        const balanceList = [];
        for (const participantId in participantExpenses) {
          if (participantExpenses.hasOwnProperty(participantId)) {
            const amount = participantExpenses[participantId];
            const balance = amount - averageAmount;
            balanceList.push({
              participantId: participantId,
              participantName: participantMap[participantId] || `参与者${participantId}`,
              balance: balance
            });
          }
        }
        
        return balanceList;
      }
    } catch (error) {
      console.error('计算余额列表失败:', error);
    }
    
    return [];
  },
  
  // 计算转账列表
  calculateTransferList: function(balanceList) {
    try {
      // 分离欠款和收款的人
      const debtors = [];
      const creditors = [];
      
      // 筛选和转换余额列表中的项
      for (let i = 0; i < balanceList.length; i++) {
        const item = balanceList[i];
        if (item.balance < -0.01) { // 考虑浮点数精度问题
          debtors.push({
            id: item.id,
            name: item.name,
            balance: Math.abs(item.balance)
          });
        } else if (item.balance > 0.01) { // 考虑浮点数精度问题
          creditors.push({
            id: item.id,
            name: item.name,
            balance: item.balance
          });
        }
      }
      
      // 按余额降序排序，优先处理大额交易
      debtors.sort(function(a, b) {
        return b.balance - a.balance;
      });
      
      creditors.sort(function(a, b) {
        return b.balance - a.balance;
      });
      
      const transfers = [];
      let debtorIndex = 0;
      let creditorIndex = 0;
      
      // 贪心算法计算最小转账次数
      while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
        const debtor = debtors[debtorIndex];
        const creditor = creditors[creditorIndex];
        
        // 计算转账金额
        const transferAmount = Math.min(debtor.balance, creditor.balance);
        
        // 添加转账记录，确保字段与WXML模板匹配
        transfers.push({
          from: debtor.name, // 使用name字段，与WXML中的item.from对应
          to: creditor.name, // 使用name字段，与WXML中的item.to对应
          amount: parseFloat(transferAmount.toFixed(2))
        });
        
        // 更新余额
        debtor.balance = parseFloat((debtor.balance - transferAmount).toFixed(2));
        creditor.balance = parseFloat((creditor.balance - transferAmount).toFixed(2));
        
        // 如果债务还清，移动到下一个债务人
        if (debtor.balance <= 0.01) {
          debtorIndex++;
        }
        
        // 如果债权还清，移动到下一个债权人
        if (creditor.balance <= 0.01) {
          creditorIndex++;
        }
      }
      
      return transfers;
    } catch (error) {
      console.error('计算转账列表失败:', error);
    }
    
    return [];
  },


  // 切换显示详情
  toggleDetails: function () {
    this.setData({
      showDetails: !this.data.showDetails
    });
  },

  // 保存为图片
  saveImage: function () {
    // 首先请求用户授权保存图片到相册
    wx.authorize({
      scope: 'scope.writePhotosAlbum',
      success: () => {
        this.drawResultToCanvas();
      },
      fail: () => {
        // 如果用户拒绝授权，引导用户打开设置页
        wx.showModal({
          title: '权限请求',
          content: '保存图片需要访问相册权限，请前往设置开启',
          confirmText: '去设置',
          success: (res) => {
            if (res.confirm) {
              wx.openSetting();
            }
          }
        });
      }
    });
  },

  // 将结果绘制到canvas并保存
  drawResultToCanvas: function () {
    // 设置canvas尺寸
    const width = 300;
    const height = this.calculateCanvasHeight(); // 动态计算canvas高度
    
    // 更新canvas样式以适应内容
    this.setData({
      canvasWidth: width,
      canvasHeight: height
    });
    
    // 创建canvas上下文
    const ctx = wx.createCanvasContext('shareCanvas');
    
    // 设置白色背景
    ctx.setFillStyle('#ffffff');
    ctx.fillRect(0, 0, width, height);
    
    // 绘制标题
    ctx.setFontSize(18);
    ctx.setFillStyle('#333333');
    ctx.setTextAlign('center');
    ctx.fillText('费用分摊结果', width / 2, 30);
    
    let yPosition = 60;
    
    // 绘制总金额和参与人数
    ctx.setFontSize(14);
    ctx.setTextAlign('left');
    ctx.setFillStyle('#666666');
    ctx.fillText(`总金额: ¥${this.data.totalAmount}`, 30, yPosition);
    ctx.fillText(`参与人数: ${this.data.participants.length} 人`, 30, yPosition + 25);
    
    yPosition += 40;
    
    // 绘制分割线
    ctx.setStrokeStyle('#eeeeee');
    ctx.setLineWidth(1);
    ctx.moveTo(20, yPosition);
    ctx.lineTo(width - 20, yPosition);
    ctx.stroke();
    
    yPosition += 20;
    
    // 绘制收支明细标题
    ctx.setFontSize(16);
    ctx.setFillStyle('#333333');
    ctx.fillText('参与者余额', 30, yPosition);
    
    yPosition += 25;
    
    // 绘制参与者余额
    this.data.balanceList.forEach((item) => {
      ctx.setFontSize(14);
      ctx.setFillStyle('#666666');
      ctx.fillText(item.name, 30, yPosition);
      
      ctx.setTextAlign('right');
      ctx.setFillStyle(item.balance >= 0 ? '#28a745' : '#dc3545');
      ctx.fillText(`${item.balance >= 0 ? '+' : ''}¥${item.balance}`, width - 30, yPosition);
      ctx.setTextAlign('left');
      
      yPosition += 25;
    });
    
    yPosition += 15;
    
    // 绘制分割线
    ctx.setStrokeStyle('#eeeeee');
    ctx.setLineWidth(1);
    ctx.moveTo(20, yPosition);
    ctx.lineTo(width - 20, yPosition);
    ctx.stroke();
    
    yPosition += 20;
    
    // 绘制转账建议标题
    ctx.setFontSize(16);
    ctx.setFillStyle('#333333');
    ctx.fillText('汇总转账建议', 30, yPosition);
    
    yPosition += 25;
    
    // 绘制转账建议
    if (this.data.transferList.length > 0) {
      this.data.transferList.forEach((item) => {
        ctx.setFontSize(14);
        ctx.setFillStyle('#666666');
        ctx.fillText(`${item.from} → ${item.to}: ¥${item.amount}`, 30, yPosition);
        yPosition += 25;
      });
    } else {
      ctx.setFontSize(14);
      ctx.setFillStyle('#999999');
      ctx.fillText('无需转账', 30, yPosition);
      yPosition += 25;
    }
    
    // 绘制轮次结果详情（如果有）
      if (this.data.roundResults && this.data.roundResults.length > 0) {
        yPosition += 15;
        
        // 绘制分割线
        ctx.setStrokeStyle('#eeeeee');
        ctx.setLineWidth(1);
        ctx.moveTo(20, yPosition);
        ctx.lineTo(width - 20, yPosition);
        ctx.stroke();
        
        yPosition += 20;
        
        // 绘制轮次结果标题
        ctx.setFontSize(16);
        ctx.setFillStyle('#333333');
        ctx.setTextAlign('left');
        ctx.fillText('轮次结果详情', 30, yPosition);
        
        // 遍历每个轮次
        this.data.roundResults.forEach((round, roundIndex) => {
          yPosition += 25;
          
          // 轮次标题
          ctx.setFontSize(14);
          ctx.setFillStyle('#555555');
          ctx.fillText(`轮次 ${roundIndex + 1}: ${round.name || '默认轮次'}`, 30, yPosition);
          
          // 轮次总金额
          yPosition += 20;
          ctx.setFontSize(13);
          ctx.setFillStyle('#666666');
          ctx.fillText(`总金额: ¥${round.totalExpense}`, 40, yPosition);
          
          // 轮次参与者余额
          if (round.participants && round.participants.length > 0) {
            yPosition += 15;
            ctx.setFontSize(13);
            ctx.setFillStyle('#555555');
            ctx.fillText('参与者余额:', 40, yPosition);
            
            round.participants.forEach((participant) => {
              if (Math.abs(participant.balance) > 0.01) { // 只显示非零余额
                yPosition += 18;
                ctx.setFontSize(12);
                ctx.setFillStyle('#666666');
                ctx.fillText(participant.name, 50, yPosition);
                
                ctx.setTextAlign('right');
                ctx.setFillStyle(participant.balance >= 0 ? '#28a745' : '#dc3545');
                ctx.fillText(`${participant.balance >= 0 ? '+' : ''}¥${participant.balance}`, width - 30, yPosition);
                ctx.setTextAlign('left');
              }
            });
          }
          
          // 轮次转账信息
          if (round.transfers && round.transfers.length > 0) {
            yPosition += 15;
            ctx.setFontSize(13);
            ctx.setFillStyle('#555555');
            ctx.fillText('轮次内转账:', 40, yPosition);
            
            round.transfers.forEach((transfer) => {
              yPosition += 18;
              ctx.setFontSize(12);
              ctx.setFillStyle('#666666');
              ctx.fillText(`${transfer.from} → ${transfer.to}: ¥${transfer.amount}`, 50, yPosition);
            });
          } else {
            yPosition += 18;
            ctx.setFontSize(12);
            ctx.setFillStyle('#999999');
            ctx.fillText('无需转账', 50, yPosition);
          }
          
          // 轮次之间的间隔
          yPosition += 10;
        });
      }
      
      // 绘制底部信息
      yPosition += 20;
      ctx.setFontSize(12);
      ctx.setFillStyle('#999999');
      ctx.setTextAlign('center');
      ctx.fillText('费用分摊助手', width / 2, yPosition);
    
    // 绘制完成后保存
    ctx.draw(false, () => {
      // 将canvas内容导出为图片
      wx.canvasToTempFilePath({
        canvasId: 'shareCanvas',
        success: (res) => {
          // 保存图片到相册
          wx.saveImageToPhotosAlbum({
            filePath: res.tempFilePath,
            success: () => {
              wx.showToast({
                title: '保存成功',
                icon: 'success'
              });
            },
            fail: (err) => {
              console.error('保存图片失败:', err);
              wx.showToast({
                title: '保存失败',
                icon: 'none'
              });
            }
          });
        },
        fail: (err) => {
          console.error('导出canvas失败:', err);
          wx.showToast({
            title: '生成图片失败',
            icon: 'none'
          });
        }
      });
    });
  },

  // 计算canvas所需高度
  calculateCanvasHeight: function () {
    // 基础高度（标题、汇总信息、分割线等）
    let baseHeight = 200;
    // 每个参与者余额项高度
    const balanceItemHeight = this.data.balanceList.length * 25;
    // 每个转账建议项高度
    const transferItemHeight = Math.max(1, this.data.transferList.length) * 25;
    // 底部信息高度
    const footerHeight = 50;
    
    // 轮次结果详情部分高度
    let roundResultsHeight = 0;
    if (this.data.roundResults && this.data.roundResults.length > 0) {
      roundResultsHeight += 55; // 分割线和标题高度
      
      // 每个轮次的高度
      this.data.roundResults.forEach((round) => {
        roundResultsHeight += 85; // 基础信息高度（标题、总金额）
        
        // 参与者余额高度
        if (round.participants && round.participants.length > 0) {
          // 计算非零余额的参与者数量
          const nonZeroParticipants = round.participants.filter(p => Math.abs(p.balance) > 0.01).length;
          if (nonZeroParticipants > 0) {
            roundResultsHeight += 33 + nonZeroParticipants * 18;
          }
        }
        
        // 转账信息高度
        if (round.transfers && round.transfers.length > 0) {
          roundResultsHeight += 33 + round.transfers.length * 18;
        } else {
          roundResultsHeight += 38; // "无需转账"文字高度
        }
        
        // 轮次间隔
        roundResultsHeight += 10;
      });
    }
    
    return baseHeight + balanceItemHeight + transferItemHeight + roundResultsHeight + footerHeight;
  },

  // 返回修改
  back: function () {
    wx.navigateBack();
  },

  // 开始新的一轮
  newRound: function () {
    wx.showModal({
      title: '确认开始',
      content: '确定要开始新的一轮计算吗？',
      success: function(res) {
        if (res.confirm) {
          const app = getApp();
          const roundManager = app.roundManager;
          
          // 添加新轮次
          roundManager.addRound();
          
          // 返回首页
          wx.navigateTo({
            url: '/pages/index/index'
          });
        }
      }
    });
  }
});