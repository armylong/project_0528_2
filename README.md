# 报价配置与合同生成系统 (MVP)

工业设备销售快速报价、主管审批折扣、生成合同草案的 MVP 可运行版本。

## 技术栈

- **前端框架**: Next.js 14 + TypeScript + Tailwind CSS
- **UI 组件**: 自定义组件 (类似 shadcn/ui 风格)
- **数据库**: PostgreSQL + Prisma ORM
- **认证**: 基于 Cookie Session 的简单认证
- **部署**: Docker Compose

## 核心业务流程

```
选择产品 → 生成报价 → 超折扣审批 → 转合同
```

- 报价状态: draft → pending_approval → approved/rejected → contracted
- 折扣阈值: 5% 以下无需审批，5% 以上需要主管审批
- 合同编号幂等: 重复点击生成合同只返回同一合同编号

## 数据表 (7张)

| 表名 | 说明 |
|------|------|
| `users` | 用户表 (销售/主管) |
| `products` | 产品表 (工业设备) |
| `price_rules` | 价格规则表 |
| `quotes` | 报价表 |
| `quote_lines` | 报价行项目表 |
| `approval_records` | 审批记录表 |
| `contracts` | 合同表 |

## 企业级特征

### 1. 审批状态机

```
draft (草稿)
    ↓ submit (销售/主管)
pending_approval (待审批)
    ↓ approve (主管)    ↓ reject (主管)
approved (已通过)       rejected (已驳回)
    ↓ contract (销售/主管)    ↓ revert (销售/主管)
contracted (已转合同)         draft (草稿)
```

### 2. 合同编号幂等

- 已转合同的报价再次调用生成合同 API，**返回相同的合同编号**，不创建新记录
- 使用数据库唯一约束 + 业务逻辑双重保证幂等性

## 快速启动

### 方式一: Docker Compose (推荐)

```bash
# 1. 启动服务
docker-compose up -d

# 2. 初始化数据库 (首次运行需要)
docker exec -it quote-system-app npx prisma migrate dev --name init
docker exec -it quote-system-app npx prisma db seed

# 3. 访问应用
# 打开浏览器: http://localhost:3000
```

### 方式二: 本地开发

```bash
# 1. 安装依赖
npm install

# 2. 启动 PostgreSQL (需要本地安装或使用 Docker)
docker run --name postgres -e POSTGRES_PASSWORD=postgres123 -e POSTGRES_DB=quote_system -p 5432:5432 -d postgres:15

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env 文件，确保 DATABASE_URL 正确

# 4. 初始化数据库
npx prisma migrate dev --name init
npx prisma db seed

# 5. 启动开发服务器
npm run dev

# 6. 访问应用
# 打开浏览器: http://localhost:3000
```

## 测试账号

| 用户名 | 密码 | 角色 | 说明 |
|--------|------|------|------|
| `seller` | `seller123` | 销售 | 创建报价、提交审批、生成合同 |
| `manager` | `manager123` | 主管 | 审批报价、查看所有报价 |

## 前端页面 (4个)

| 页面 | 路径 | 说明 |
|------|------|------|
| 报价配置器 | `/quotes/new` | 选择产品、数量、折扣，实时显示总价 |
| 报价列表 | `/quotes` | 按 draft/pending/approved/contracted 筛选 |
| 审批页面 | `/approvals` | 主管查看折扣和毛利风险，通过/驳回 |
| 合同草案页 | `/contracts/:id` | 展示合同编号和报价明细文本预览 |

## API 接口 (12个)

### 1. 登录

```bash
# POST /api/auth/login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"seller","password":"seller123"}'

# 响应:
{
  "user": {
    "id": "user_id",
    "username": "seller",
    "name": "张三",
    "role": "SELLER"
  }
}
```

### 2. 获取当前用户

```bash
# GET /api/auth/login (需要登录)
curl http://localhost:3000/api/auth/login
```

### 3. 登出

```bash
# POST /api/auth/logout
curl -X POST http://localhost:3000/api/auth/logout
```

### 4. 产品列表

```bash
# GET /api/products
curl http://localhost:3000/api/products

# 响应:
{
  "products": [
    {
      "id": "product_id",
      "sku": "IND-001",
      "name": "工业机器人手臂 IR-100",
      "unitPrice": 85000,
      "costPrice": 52000,
      "category": "工业机器人"
    }
  ]
}
```

### 5. 报价试算

```bash
# POST /api/quotes/calculate
curl -X POST http://localhost:3000/api/quotes/calculate \
  -H "Content-Type: application/json" \
  -d '{
    "lines": [
      {
        "productId": "product_id",
        "quantity": 2,
        "discountPercent": 12
      }
    ]
  }'

# 响应:
{
  "totalAmount": 170000,
  "discountPercent": 12,
  "discountAmount": 20400,
  "finalAmount": 149600,
  "grossMargin": 30.5,
  "requiresApproval": true,
  "approvalThreshold": 5
}
```

### 6. 创建报价

```bash
# POST /api/quotes
curl -X POST http://localhost:3000/api/quotes \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "某某科技有限公司",
    "customerEmail": "contact@example.com",
    "customerPhone": "021-12345678",
    "notes": "重要客户，首次合作",
    "lines": [
      {
        "productId": "product_id",
        "quantity": 2,
        "discountPercent": 12
      }
    ]
  }'
```

### 7. 报价列表

```bash
# GET /api/quotes
# GET /api/quotes?status=pending_approval (按状态筛选)
curl http://localhost:3000/api/quotes
```

### 8. 报价详情

```bash
# GET /api/quotes/:quoteId
curl http://localhost:3000/api/quotes/quote_id
```

### 9. 提交审批

```bash
# POST /api/quotes/:quoteId/submit
curl -X POST http://localhost:3000/api/quotes/quote_id/submit
```

### 10. 审批通过

```bash
# POST /api/quotes/:quoteId/approve (需要主管角色)
curl -X POST http://localhost:3000/api/quotes/quote_id/approve \
  -H "Content-Type: application/json" \
  -d '{"comments": "同意此折扣"}'
```

### 11. 审批驳回

```bash
# POST /api/quotes/:quoteId/reject (需要主管角色)
curl -X POST http://localhost:3000/api/quotes/quote_id/reject \
  -H "Content-Type: application/json" \
  -d '{"comments": "折扣过大，请重新评估"}'
```

### 12. 生成合同

```bash
# POST /api/contracts/generate
curl -X POST http://localhost:3000/api/contracts/generate \
  -H "Content-Type: application/json" \
  -d '{"quoteId": "quote_id"}'

# 响应:
{
  "contract": {
    "id": "contract_id",
    "contractNumber": "CT-202605-1234",
    "status": "draft",
    "finalAmount": 149600,
    "previewText": "..."
  },
  "isNew": true,
  "message": "合同已创建"
}

# 重复调用同一 quoteId，返回相同合同编号:
{
  "contract": {
    "contractNumber": "CT-202605-1234"  # 相同编号
  },
  "isNew": false,
  "message": "合同已存在，返回已有合同编号"
}
```

### 13. 合同详情

```bash
# GET /api/contracts/:contractId
curl http://localhost:3000/api/contracts/contract_id
```

### 14. 简单统计

```bash
# GET /api/stats
curl http://localhost:3000/api/stats
```

## 验收步骤

### 步骤 1: 销售创建含 12% 折扣的报价

1. 打开浏览器，访问 http://localhost:3000
2. 使用账号 `seller` / `seller123` 登录
3. 点击「新建报价」
4. 填写客户信息（客户名称必填）
5. 在右侧产品列表中点击产品添加到报价
6. 设置「统一折扣」为 **12%**
7. 观察价格计算区域显示「需要主管审批」提示
8. 点击「创建报价单」

### 步骤 2: 提交后状态变为待审批

1. 报价创建成功后自动跳转到报价详情页
2. 观察状态为「草稿」
3. 点击「提交审批」按钮
4. 状态变为「待审批」
5. 或者在报价列表页按 `pending_approval` 筛选查看

### 步骤 3: 主管审批通过

1. 退出当前登录（右上角退出按钮）
2. 使用账号 `manager` / `manager123` 登录
3. 点击「审批管理」菜单
4. 看到待审批的报价单，显示风险提示：
   - 折扣 12% 超过自动审批阈值 5%
   - 毛利率可能偏低
5. 点击「通过」按钮
6. 报价从待审批列表消失，状态变为「已通过」

### 步骤 4: 销售生成合同草案

1. 退出主管账号，用 `seller` / `seller123` 重新登录
2. 进入「报价列表」，找到刚才审批通过的报价
3. 点击「生成合同」图标（或进入报价详情页点击「生成合同」）
4. 自动跳转到合同详情页
5. 观察：
   - 合同编号已生成（格式：CT-YYYYMM-NNNN）
   - 合同状态为「草案」
   - 显示完整的合同文本预览

### 步骤 5: 验证幂等性和权限控制

**验证合同编号幂等**
1. 回到报价详情页，再次点击「生成合同」
2. 观察：
   - 跳转回同一合同详情页
   - 合同编号与之前完全相同
   - 没有创建新的合同

**验证未审批报价不能转合同**
1. 新建一个报价，状态为「草稿」或「待审批」
2. 尝试直接调用生成合同 API 或访问合同生成页面
3. 预期：
   - 报错提示「只有已通过审批的报价才能转合同」
   - 报价详情页不显示「生成合同」按钮

## 项目结构

```
next-prisma-mvp/
├── prisma/
│   ├── schema.prisma    # 数据模型定义 (7张表)
│   └── seed.ts          # 初始化数据 (产品、测试账号)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/login/route.ts     # 登录/获取当前用户
│   │   │   ├── auth/logout/route.ts    # 登出
│   │   │   ├── products/route.ts       # 产品列表
│   │   │   ├── quotes/
│   │   │   │   ├── route.ts            # 创建报价/报价列表
│   │   │   │   ├── calculate/route.ts  # 报价试算
│   │   │   │   └── [quoteId]/
│   │   │   │       ├── route.ts        # 报价详情
│   │   │   │       ├── submit/route.ts # 提交审批
│   │   │   │       ├── approve/route.ts# 审批通过
│   │   │   │       └── reject/route.ts # 审批驳回
│   │   │   ├── contracts/
│   │   │   │   ├── generate/route.ts   # 生成合同 (幂等)
│   │   │   │   └── [contractId]/route.ts # 合同详情
│   │   │   ├── stats/route.ts          # 简单统计
│   │   │   └── utils.ts                 # API 工具函数
│   │   ├── login/page.tsx               # 登录页
│   │   ├── page.tsx                     # 首页/Dashboard
│   │   ├── quotes/
│   │   │   ├── page.tsx                 # 报价列表
│   │   │   ├── new/page.tsx             # 报价配置器
│   │   │   └── [quoteId]/page.tsx       # 报价详情
│   │   ├── approvals/page.tsx           # 审批管理
│   │   ├── contracts/
│   │   │   ├── page.tsx                 # 合同列表
│   │   │   └── [contractId]/page.tsx    # 合同详情
│   │   ├── layout.tsx                   # 根布局
│   │   └── globals.css                  # 全局样式
│   ├── contexts/
│   │   └── auth-context.tsx             # 认证上下文
│   ├── components/
│   │   └── navbar.tsx                   # 导航栏
│   └── lib/
│       ├── prisma.ts                    # Prisma 客户端
│       ├── auth.ts                      # 认证工具
│       ├── session.ts                   # Session 管理
│       ├── quote-status-machine.ts      # 审批状态机
│       ├── quote-calculator.ts          # 报价计算器
│       ├── contract-generator.ts        # 合同生成器 (幂等)
│       └── mock-providers.ts            # Mock 服务 (邮件/PDF等)
├── docker-compose.yml                   # Docker 编排
├── Dockerfile                           # 应用镜像
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── .env.example                         # 环境变量示例
```

## Mock Provider 说明

以下功能均使用 Mock Provider，仅输出日志：

| 功能 | Mock 实现 |
|------|----------|
| 邮件通知 | 输出到 console.log |
| PDF 导出 | 返回 mock URL |
| 电子签章 | 返回 mock 签章 ID |
| 对象存储 | 返回 mock 存储 URL |

## 开发命令

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 启动生产服务器
npm run start

# Prisma 命令
npm run prisma:generate   # 生成 Prisma Client
npm run prisma:migrate    # 执行数据库迁移
npm run prisma:seed       # 执行 Seed 数据
npm run prisma:studio     # 打开 Prisma Studio
```

## 注意事项

1. **Session 存储**: 当前使用内存存储 Session，重启后需要重新登录。生产环境建议使用 Redis。
2. **密码安全**: Seed 数据中密码使用 bcrypt 哈希存储。
3. **折扣阈值**: 5% 的审批阈值在 `src/lib/quote-calculator.ts` 中定义。
4. **合同编号格式**: CT-YYYYMM-NNNN，可在 `src/lib/contract-generator.ts` 中修改。

## 许可证

MIT License
