# 记账小程序

一款简洁的微信小程序记账软件，帮助用户方便快捷地记录日常收支，并清晰地展示资金余额。

## 功能特性

- ✅ **首页余额展示** - 清晰显示当月资金余额
- ✅ **快速记账** - 支持收入/支出快速录入
- ✅ **自动登录** - 基于微信登录的无感认证
- ✅ **实时刷新** - 记账后自动刷新余额数据

## 项目结构

```
cf_mp/
├── app.js                    # 应用入口，处理用户登录
├── app.json                  # 全局配置
├── app.wxss                  # 全局样式
├── pages/
│   ├── index/               # 首页 - 余额展示
│   │   ├── index.js
│   │   ├── index.wxml
│   │   ├── index.wxss
│   │   └── index.json
│   └── add-record/          # 记账页 - 收支录入
│       ├── add-record.js
│       ├── add-record.wxml
│       ├── add-record.wxss
│       └── add-record.json
├── utils/
│   ├── api.js               # API 请求工具（JWT认证、接口封装）
│   └── util.js              # 通用工具函数
└── design/                  # UI 设计稿
    ├── main.png
    └── input.png
```

## 技术架构

### 前端技术
- 微信小程序原生框架 (WXML, WXSS, JS)
- Glass-Easel 组件框架

### 后端集成
- RESTful API
- JWT Token 认证
- 详见 `API_SPEC.md` 文档

## 开发指南

### 1. 配置后端 API 地址

编辑 `utils/api.js` 文件，修改 API 基础地址：

```javascript
const API_BASE_URL = 'https://your-api-domain.com'  // 修改为你的后端地址
```

### 2. 使用微信开发者工具打开项目

**macOS**:
```bash
/Applications/wechatwebdevtools.app/Contents/MacOS/cli open --project "/Users/jimmy/work/cf_mp"
```

**Windows**:
```bash
"C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat" open --project "项目路径"
```

### 3. 配置 AppID

在 `project.config.json` 中已配置 AppID：`wx68cb5c5c294a1470`

如需修改，请在微信开发者工具中重新配置。

## API 接口说明

本项目使用以下核心 API（详见 `API_SPEC.md`）：

| 接口 | 方法 | 功能 | 认证 |
|------|------|------|------|
| `/api/login` | POST | 用户登录，获取 JWT Token | ❌ |
| `/api/balance` | GET | 获取当月余额 | ✅ |
| `/api/record` | POST | 添加收支记录 | ✅ |
| `/api/records` | GET | 查询记录列表 | ✅ |

### 认证流程

1. 小程序启动时，`app.js` 自动调用 `wx.login()` 获取 code
2. 使用 code 调用 `/api/login` 获取 JWT Token
3. Token 存储在本地 Storage，有效期 7 天
4. 后续所有请求自动在 Header 中携带 `Authorization: Bearer <token>`

## 页面功能

### 首页 (pages/index)

- 显示当月余额（调用 `/api/balance`）
- "记一笔"按钮跳转到记账页
- 每次进入页面自动刷新余额
- 底部导航栏

### 记账页 (pages/add-record)

- 收入/支出类型切换（默认支出）
- 金额输入（支持小数点后两位）
- 备注输入（可选）
- 提交校验：金额必须大于 0
- 提交成功后自动返回首页

## 数据流程

```
1. 用户打开小程序
   ↓
2. app.js 自动登录，获取 Token
   ↓
3. 首页加载，调用 getBalance() 显示余额
   ↓
4. 用户点击"记一笔"
   ↓
5. 进入记账页，填写信息
   ↓
6. 点击"确认记账"，调用 addRecord()
   ↓
7. 提交成功，返回首页
   ↓
8. 首页 onShow() 自动刷新余额
```

## 样式设计

- **主题色**：`#5fca9c` (绿色，用于按钮和强调)
- **渐变色**：`#a8e6cf` → `#6dd5ed` (余额卡片背景)
- **背景色**：`#f5f5f5` (页面背景)
- **圆角**：`16rpx` / `24rpx`
- **响应式单位**：rpx (750rpx = 屏幕宽度)

## 开发规范

- 遵循微信小程序开发规范
- API 请求统一通过 `utils/api.js` 封装
- 金额计算精确到小数点后两位
- 所有异步操作添加 loading 和错误提示
- 代码简洁，避免过度设计

## 待扩展功能

- [ ] 账单列表页面（查看历史记录）
- [ ] 按月份筛选记录
- [ ] 收支统计图表
- [ ] 分类管理
- [ ] 数据导出

## 相关文档

- `PRD.md` - 产品需求文档
- `API_SPEC.md` - API 接口规范
- `CLAUDE.md` - Claude Code 开发指南
- `design/` - UI 设计稿

## 许可

MIT License
