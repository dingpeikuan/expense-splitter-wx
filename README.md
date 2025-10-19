# AA计算器小程序 - 模块化重构版

这是一个用于计算和分摊费用的微信小程序，支持多人费用的公平分摊、收支平衡计算和转账建议生成。

*模块化重构版本：采用清晰的分层架构，将核心功能拆分为独立模块，提高代码可维护性和扩展性。*

## 版本信息

- 当前版本：1.1.0（模块化重构版）
- 更新日期：2024-01-01
- 重构日期：2024-01-15

## 功能特点

- **参与者管理**：添加和删除参与AA的成员
- **费用记录**：记录各项费用的描述、金额和支付人
- **智能计算**：自动计算总金额、人均费用和每个人的收支情况
- **转账建议**：基于贪心算法生成最优的转账方案，减少转账次数
- **历史记录**：保存计算历史，支持查看过往记录
- **结果分享**：将计算结果导出为图片并分享

## 项目结构（模块化重构版）

```
├── app.js              # 应用入口文件
├── app.json            # 全局配置
├── app.wxss            # 全局样式
├── components/         # 自定义组件
│   └── custom-tab-bar/ # 自定义底部导航栏
├── images/             # 图片资源
│   ├── history-active.png # 历史记录激活图标
│   ├── history.png      # 历史记录图标
│   ├── home-active.png   # 首页激活图标
│   └── home.png          # 首页图标
├── utils/              # 工具和管理器模块（新增）
│   ├── ParticipantManager.js    # 参与者管理器
│   ├── RoundManager.js          # 轮次管理器
│   ├── ExpenseManager.js        # 费用管理器
│   ├── CalculationManager.js    # 计算管理器
│   ├── ResultManager.js         # 结果管理器
│   └── testModules.js           # 模块测试工具
├── pages/              # 页面目录
│   ├── index/          # 首页（费用输入）
│   ├── result/         # 结果页面
│   └── history/        # 历史记录页面
├── project.config.json    # 项目配置文件
├── project.private.config.json # 私有配置文件
├── package.json        # 项目依赖配置
├── package-lock.json   # 依赖版本锁定文件
└── README.md           # 项目说明
```

## 核心功能说明

### 1. 数据管理架构（模块化重构）

#### 数据存储层
- **DataStore**：负责底层数据的持久化存储和读取，实现缓存机制提高性能

#### 数据访问层
- **DataManager**：业务逻辑层的数据访问接口，处理数据验证和业务规则，为上层模块提供统一的数据操作接口

数据存储在微信小程序的本地存储中，支持自动保存和恢复。

### 2. 核心业务模块（模块化重构）

#### 参与者管理 (ParticipantManager)
- 添加、删除和更新参与者
- 根据ID或名称查询参与者信息
- 管理参与者与费用的关联关系

#### 轮次管理 (RoundManager)
- 创建和管理多个费用计算轮次
- 轮次切换和数据隔离
- 轮次数据备份和恢复

#### 费用管理 (ExpenseManager)
- 添加和管理费用记录
- 支持费用描述、金额和支付人设置
- 费用数据的增删改查操作

#### 计算管理 (CalculationManager)
- 费用分摊算法实现
- 生成最优支付路径
- 计算各参与者收支情况

#### 结果管理 (ResultManager)
- 格式化计算结果
- 生成结果展示数据
- 管理历史计算记录

### 3. 计算逻辑

`CalculationManager`类负责所有计算功能：
- 计算总金额和人均费用
- 计算每个参与者的收支情况
- 使用贪心算法生成最少次数的转账建议

### 4. 历史记录

支持保存多次计算记录，可以查看历史记录并重新生成计算结果。

### 5. 结果导出

可以将计算结果生成图片并保存到手机相册，方便分享给其他参与者。

## 使用说明

1. **添加参与者**：在首页输入参与者姓名并点击添加
2. **记录费用**：选择费用描述、金额和支付人，点击添加费用
3. **查看结果**：添加所有费用后，点击计算按钮查看详细结果
4. **分享结果**：在结果页面可选择保存图片到相册
5. **历史记录**：在底部导航栏切换到历史记录页面，可查看和管理历史计算记录

## 技术亮点

- **模块化架构**：采用清晰的分层设计，各模块职责明确，耦合度低
- **面向对象设计**：完全的面向对象实现，代码结构清晰易维护
- **数据持久化**：高效的数据缓存和存储机制，确保数据安全
- **算法优化**：实现了贪心算法优化转账方案，减少转账次数
- **模块测试**：内置测试工具，便于验证模块功能和排查问题
- **良好的用户体验**：完善的错误处理和友好的交互设计
- **功能完整性**：支持图片生成和分享功能

## API文档

### ParticipantManager (参与者管理器)

#### 方法列表

| 方法名 | 参数 | 返回值 | 描述 |
|-------|------|--------|------|
| `addParticipant(name)` | name: String 参与者名称 | Object 参与者对象 | 添加新参与者 |
| `removeParticipant(id)` | id: String 参与者ID | Boolean 是否删除成功 | 删除参与者 |
| `getParticipantById(id)` | id: String 参与者ID | Object 参与者对象 | 根据ID获取参与者 |
| `getAllParticipants()` | 无 | Array 参与者列表 | 获取所有参与者 |
| `updateParticipant(id, name)` | id: String 参与者ID<br>name: String 新名称 | Object 更新后的参与者对象 | 更新参与者信息 |
| `clearParticipants()` | 无 | Boolean 是否清空成功 | 清空所有参与者 |

#### 使用示例

```javascript
// 添加参与者
const participant = participantManager.addParticipant('张三');

// 获取所有参与者
const participants = participantManager.getAllParticipants();

// 删除参与者
participantManager.removeParticipant(participant.id);
```

### ExpenseManager (费用管理器)

#### 方法列表

| 方法名 | 参数 | 返回值 | 描述 |
|-------|------|--------|------|
| `addExpense(description, amount, payerId)` | description: String 费用描述<br>amount: Number 费用金额<br>payerId: String 支付者ID | Object 费用对象 | 添加费用记录 |
| `removeExpense(id)` | id: String 费用ID | Boolean 是否删除成功 | 删除费用记录 |
| `getAllExpenses()` | 无 | Array 费用列表 | 获取所有费用记录 |
| `updateExpense(id, data)` | id: String 费用ID<br>data: Object 更新数据 | Object 更新后的费用对象 | 更新费用记录 |
| `clearExpenses()` | 无 | Boolean 是否清空成功 | 清空所有费用记录 |

#### 使用示例

```javascript
// 添加费用
const expense = expenseManager.addExpense('午餐', 100, 'participant1');

// 获取所有费用
const expenses = expenseManager.getAllExpenses();

// 更新费用
const updatedExpense = expenseManager.updateExpense(expense.id, { amount: 120 });
```

### CalculationManager (计算管理器)

#### 方法列表

| 方法名 | 参数 | 返回值 | 描述 |
|-------|------|--------|------|
| `calculate()` | 无 | Object 计算结果 | 执行计算逻辑 |
| `calculateTransfers(balances)` | balances: Array 余额列表 | Array 转账建议列表 | 计算最优转账方案 |
| `getTotalExpense()` | 无 | Number 总费用 | 获取总费用 |
| `getAverageExpense()` | 无 | Number 平均费用 | 获取平均费用 |
| `getParticipantBalances()` | 无 | Array 参与者余额列表 | 获取参与者余额 |

#### 使用示例

```javascript
// 执行计算
const results = calculationManager.calculate();

// 单独计算转账方案
const transfers = calculationManager.calculateTransfers(balances);

// 获取总费用
const total = calculationManager.getTotalExpense();
```

### RoundManager (轮次管理器)

#### 方法列表

| 方法名 | 参数 | 返回值 | 描述 |
|-------|------|--------|------|
| `createRound(name)` | name: String 轮次名称 | Object 轮次对象 | 创建新轮次 |
| `switchRound(roundId)` | roundId: String 轮次ID | Boolean 是否切换成功 | 切换到指定轮次 |
| `getCurrentRound()` | 无 | Object 当前轮次对象 | 获取当前轮次 |
| `getAllRounds()` | 无 | Array 轮次列表 | 获取所有轮次 |
| `saveRound()` | 无 | Boolean 是否保存成功 | 保存当前轮次 |
| `deleteRound(roundId)` | roundId: String 轮次ID | Boolean 是否删除成功 | 删除指定轮次 |

#### 使用示例

```javascript
// 创建新轮次
const round = roundManager.createRound('聚餐');

// 切换轮次
roundManager.switchRound('round1');

// 保存当前轮次
roundManager.saveRound();
```

### ResultManager (结果管理器)

#### 方法列表

| 方法名 | 参数 | 返回值 | 描述 |
|-------|------|--------|------|
| `formatResultsForDisplay(results)` | results: Object 计算结果 | Object 格式化的结果 | 格式化结果用于显示 |
| `saveResults(results)` | results: Object 计算结果 | Boolean 是否保存成功 | 保存计算结果 |
| `getSavedResults()` | 无 | Object 保存的结果 | 获取保存的结果 |
| `exportResultsToImage(results)` | results: Object 计算结果 | String 图片临时路径 | 导出结果为图片 |

#### 使用示例

```javascript
// 格式化结果
const formattedResults = resultManager.formatResultsForDisplay(results);

// 保存结果
resultManager.saveResults(results);

// 获取保存的结果
const savedResults = resultManager.getSavedResults();
```

## 数据模型

### 参与者(Participant)
```javascript
{
  id: String,      // 唯一标识符
  name: String,    // 参与者名称
  createdAt: Number // 创建时间戳
}
```

### 费用(Expense)
```javascript
{
  id: String,        // 唯一标识符
  description: String, // 费用描述
  amount: Number,    // 金额
  payerId: String,   // 支付者ID
  timestamp: String  // 记录时间
}
```

### 轮次(Round)
```javascript
{
  id: String,           // 轮次ID
  name: String,         // 轮次名称
  participants: Array,  // 参与者列表
  expenses: Array,      // 费用列表
  createdAt: Number,    // 创建时间
  updatedAt: Number     // 更新时间
}
```

### 计算结果(CalculationResult)
```javascript
{
  totalAmount: Number,           // 总费用
  averageAmount: Number,         // 平均费用
  participants: Array,           // 参与者列表
  balances: Array,               // 参与者余额列表
  transfers: Array,              // 转账建议列表
  roundResults: Array            // 轮次结果列表
}
```

### 参与者余额(ParticipantBalance)
```javascript
{
  id: String,       // 参与者ID
  name: String,     // 参与者名称
  balance: Number   // 余额（正数表示应收，负数表示应付）
}
```

### 转账建议(Transfer)
```javascript
{
  from: String,    // 付款人名称
  to: String,      // 收款人名称
  amount: Number   // 转账金额
}
```

## 开发指南

### 模块使用示例

```javascript
// 在页面中访问全局管理器实例
const app = getApp();

// 使用参与者管理器
const participant = app.participantManager.addParticipant('张三');

// 使用费用管理器
const expense = app.expenseManager.addExpense('午餐', 100, participant.id);

// 使用计算管理器
const results = app.calculationManager.calculate();

// 使用结果管理器格式化结果
const formattedResults = app.resultManager.formatResultsForDisplay(results);
```

### 模块测试

项目包含测试工具，可验证模块是否正确加载：

```javascript
// 在app.js的globalData中控制测试开关
globalData: {
  // ...
  enableModuleTests: true // 设置为false禁用测试
}
```

运行测试会在控制台输出模块加载状态，便于开发和调试。

### 错误处理

各管理器模块都包含完善的错误处理机制，可以通过try-catch捕获可能的异常：

```javascript
try {
  const participant = participantManager.addParticipant('');
} catch (error) {
  console.error('添加参与者失败:', error.message);
  wx.showToast({
    title: error.message,
    icon: 'none'
  });
}
```

### 数据持久化

所有数据默认保存在微信小程序的本地存储中，可以通过以下方式手动保存和恢复数据：

```javascript
// 保存数据
wx.setStorageSync('participants', participants);

// 恢复数据
const participants = wx.getStorageSync('participants') || [];
```

## 更新日志

### v1.1.0 (2024-01-15)
- 重构为模块化架构
- 新增轮次管理功能
- 优化计算算法性能
- 改进结果展示界面

### v1.0.0 (2024-01-01)
- 初始版本
- 实现基本的AA计算功能
- 支持参与者管理和费用记录
- 提供转账建议生成功能