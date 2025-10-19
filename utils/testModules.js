// 测试模块化重构是否成功
function testModules(appInstance) {
  console.log('开始测试模块化重构...');
  
  // 检查app实例是否存在
  if (!appInstance) {
    console.error('❌ 应用实例未找到！');
    return false;
  }
  
  console.log('✅ 应用实例已找到');
  
  // 测试模块是否正确导入和实例化
  const tests = [
    {
      name: 'ParticipantManager',
      instancePath: 'participantManager',
      methods: ['addParticipant', 'removeParticipant', 'getAllParticipants', 'getParticipantById']
    },
    {
      name: 'ExpenseManager', 
      instancePath: 'expenseManager',
      methods: ['addExpense', 'removeExpense', 'getExpenses']
    },
    {
      name: 'RoundManager',
      instancePath: 'roundManager',
      methods: ['addRound', 'switchRound', 'removeRound', 'getRounds']
    },
    {
      name: 'EnhancedRoundManager',
      instancePath: 'enhancedRoundManager',
      methods: ['getRoundsList', 'getCurrentRoundData', 'createRound']
    },
    {
      name: 'CalculationManager',
      instancePath: 'calculationManager',
      methods: ['calculate', 'calculateRoundPaymentRelations']
    },
    {
      name: 'ResultManager',
      instancePath: 'resultManager',
      methods: ['getCalculationResults', 'formatResultsForDisplay', 'saveResultsToGlobal']
    }
  ];
  
  let allPassed = true;
  
  tests.forEach(test => {
    console.log(`\n测试 ${test.name}:`);
    
    try {
      const instance = appInstance[test.instancePath];
      
      if (!instance) {
        console.error(`${test.name} 实例不存在!`);
        allPassed = false;
        return;
      }
      
      console.log(`${test.name} 实例存在 ✓`);
      
      test.methods.forEach(method => {
        if (typeof instance[method] !== 'function') {
          console.error(`${test.name}.${method} 方法不存在!`);
          allPassed = false;
        } else {
          console.log(`${test.name}.${method} 方法存在 ✓`);
        }
      });
    } catch (error) {
      console.error(`${test.name} 测试出错:`, error);
      allPassed = false;
    }
  });
  
  // 输出最终测试结果
  console.log('\n=== 测试完成 ===');
  if (allPassed) {
    console.log('✅ 所有模块测试通过！');
  } else {
    console.log('❌ 部分模块测试失败，请检查代码。');
  }
  
  return allPassed;
}

// 导出测试函数
module.exports = {
  testModules
};

// 可以在需要的地方调用测试
// const { testModules } = require('./testModules');
// testModules();