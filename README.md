# 智慧航天发射场全流程任务调度与资源保障系统

## 系统概述

本系统是智慧航天发射场的核心后端系统，实现了航天发射任务从火箭总装到发射后回收的全流程智能化调度与资源保障。

## 功能模块

### 1. 转运调度模块
- 根据转运路径、天气条件和特种车辆状态自动规划最优转运窗口
- 生成车队调度任务（含护送、警戒、应急备用车）
- 实时跟踪转运状态

### 2. 加注模块
- 根据燃料类型、温度、储量自动计算加注量和时长
- 温度修正系数自动调整加注量
- 安全隔离区状态校验（人员清场、火源管控）
- 校验不合规自动拒绝加注并通知指挥

### 3. 发射窗口模块
- 根据气象预报（风速、雷电、云层）计算发射窗口
- 卫星轨道约束自动校验
- 多窗口推荐排序
- 连续3个窗口不满足约束自动触发任务延期评估
- 生成替代方案（推迟24h/48h、轨道参数调整）

### 4. 发射后应急模块
- 遥测数据实时分析，自动判断飞行状态
- 分级触发应急响应（注意/警告/严重/自毁）
- 异常检测与自动告警
- 搜救力量自动调度至预计落点
- 落区疏散指令发布

### 5. 设备维护模块
- 各分系统（指控、测控、通信）维护保养计划自动生成
- 根据设备运行时长和状态触发维护
- 按技能自动分配至相应班组
- 维护完成后自动更新设备台账

### 6. 成本结算模块
- 任务结束后自动生成成本结算
- 按各参试单位统计人工、燃料、设备折旧
- 多方对账单自动生成
- 多级审批流程

### 7. 看板报表模块
- 每日任务准备进度看板
- 各测试项完成率统计
- 设备故障数统计
- 人员到岗率统计
- 支持按时间范围导出Excel报表

### 8. 实时推送模块
- 所有任务状态、预警、调度指令实时推送
- Socket.io 支持多房间消息分发
- 按角色、班组、分系统定向推送
- 消息已读回执

## 技术栈

- **运行时**: Node.js 18+
- **语言**: TypeScript
- **Web框架**: Express.js
- **数据库**: MongoDB + Mongoose
- **实时通信**: Socket.io
- **认证**: JWT
- **密码加密**: bcryptjs
- **报表导出**: ExcelJS
- **日志**: morgan
- **安全**: helmet, cors

## 快速开始

### 环境要求

- Node.js >= 18.0.0
- MongoDB >= 4.4

### 安装依赖

```bash
npm install
```

### 配置环境变量

复制 `.env` 文件并根据需要修改配置：

```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/space-launch-system
JWT_SECRET=your-secret-key
```

### 初始化种子数据

```bash
npm run seed
```

### 启动开发服务器

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
npm start
```

## API 接口

### 基础路径

`http://localhost:3000/api`

### 认证相关

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/auth/login` | 用户登录 | 否 |
| POST | `/auth/register` | 用户注册 | 否 |
| GET | `/auth/users` | 获取用户列表 | 是 |
| GET | `/auth/me` | 获取当前用户信息 | 是 |

### 任务管理

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/missions` | 获取任务列表 |
| GET | `/missions/:id` | 获取任务详情 |
| POST | `/missions` | 创建新任务 |
| PUT | `/missions/:id` | 更新任务 |
| PUT | `/missions/:id/status` | 更新任务状态 |
| GET | `/missions/rockets/all` | 获取火箭列表 |
| POST | `/missions/rockets` | 创建火箭 |
| GET | `/missions/vehicles/all` | 获取车辆列表 |

### 转运调度

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/transport/plan` | 规划转运窗口 |
| GET | `/transport` | 获取转运任务列表 |
| GET | `/transport/:id` | 获取转运任务详情 |
| PUT | `/transport/:id/status` | 更新转运状态 |

### 加注管理

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/fueling/plan` | 创建加注计划 |
| PUT | `/fueling/:id/start` | 开始加注 |
| PUT | `/fueling/:id/complete` | 完成加注 |
| GET | `/fueling` | 获取加注记录列表 |

### 发射窗口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/launch-windows/generate` | 生成发射窗口 |
| GET | `/launch-windows/mission/:missionId` | 获取任务的发射窗口 |
| PUT | `/launch-windows/:id/select` | 选定发射窗口 |

### 应急响应

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/emergency/telemetry` | 上传遥测数据 |
| GET | `/emergency/telemetry/mission/:missionId` | 获取任务遥测数据 |
| GET | `/emergency/emergency` | 获取应急响应列表 |
| PUT | `/emergency/emergency/:id/status` | 更新应急响应状态 |

### 设备维护

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/maintenance/generate` | 生成维护计划 |
| GET | `/maintenance/plans` | 获取维护计划列表 |
| PUT | `/maintenance/plans/:id/start` | 开始维护 |
| PUT | `/maintenance/plans/:id/complete` | 完成维护 |
| GET | `/maintenance/devices` | 获取设备列表 |
| PUT | `/maintenance/devices/:id/status` | 更新设备状态 |

### 成本结算

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/cost/generate/:missionId` | 生成成本结算 |
| GET | `/cost` | 获取结算单列表 |
| GET | `/cost/:id` | 获取结算单详情 |
| PUT | `/cost/:id/confirm` | 确认结算单 |
| PUT | `/cost/:id/reconcile` | 对账完成 |

### 看板报表

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/dashboard` | 获取看板数据 |
| GET | `/export` | 导出报表 |
| GET | `/tests` | 获取测试项列表 |
| POST | `/tests` | 创建测试项 |
| PUT | `/tests/:id` | 更新测试项 |
| GET | `/notifications` | 获取通知列表 |
| PUT | `/notifications/:id/read` | 标记通知已读 |

### WebSocket 事件

连接: `ws://localhost:3000`

| 事件名 | 说明 |
|--------|------|
| `notification` | 接收系统通知 |
| `task:transport` | 转运任务更新 |
| `task:fueling` | 加注任务更新 |
| `task:emergency` | 应急响应更新 |

加入房间:
```javascript
socket.emit('join', 'command');  // 指挥室
socket.emit('join', 'transport'); // 转运班组
socket.emit('join', 'team:加注系统班组');
```

## 测试账号

| 用户名 | 密码 | 角色 |
|--------|------|------|
| admin | 123456 | 系统管理员 |
| commander | 123456 | 指挥官 |
| op1 | 123456 | 操作手 |
| op2 | 123456 | 操作手 |

## 目录结构

```
src/
├── config/          # 配置文件
│   ├── index.ts     # 环境配置
│   ├── database.ts  # 数据库连接
│   └── socket.ts    # Socket.io配置
├── middleware/      # 中间件
│   └── auth.ts      # 认证中间件
├── models/          # 数据模型
│   ├── User.ts
│   ├── Rocket.ts
│   ├── Mission.ts
│   ├── Vehicle.ts
│   ├── TransportTask.ts
│   ├── FuelingRecord.ts
│   ├── LaunchWindow.ts
│   ├── TelemetryData.ts
│   ├── EmergencyResponse.ts
│   ├── Device.ts
│   ├── MaintenancePlan.ts
│   ├── CostSettlement.ts
│   ├── TestItem.ts
│   └── Notification.ts
├── services/        # 业务逻辑
│   ├── authService.ts
│   ├── transportService.ts
│   ├── fuelingService.ts
│   ├── launchWindowService.ts
│   ├── emergencyService.ts
│   ├── maintenanceService.ts
│   ├── costService.ts
│   ├── dashboardService.ts
│   └── notificationService.ts
├── routes/          # 路由
│   ├── auth.ts
│   ├── mission.ts
│   ├── transport.ts
│   ├── fueling.ts
│   ├── launchWindow.ts
│   ├── emergency.ts
│   ├── maintenance.ts
│   ├── cost.ts
│   └── dashboard.ts
├── utils/           # 工具函数
│   └── helpers.ts
├── app.ts           # Express应用
├── server.ts        # 服务器入口
└── seed.ts          # 种子数据
```
