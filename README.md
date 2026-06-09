# 会议室预约登记系统

一个基于 Next.js App Router + Prisma + SQLite 的会议室预约登记演示项目。

## 功能

- 日/周/月日历视图查看会议室占用。
- 用户自由注册登录，默认管理员 `admin/admin`。
- 管理员维护会议室名称、地址、容量、颜色和启用状态。
- 创建、编辑、取消预约，并保留历史记录和审计快照。
- 参会人员可自由文本输入，提交后自动记录在册，下次可直接平铺勾选。

## 本地运行

```bash
npm install
npm run db:push
npm run db:seed
npm run dev
```

打开 http://localhost:3000。

## 常用命令

```bash
npm run dev      # 启动开发服务器
npm run build    # 生产构建
npm run lint     # ESLint
npm run db:push  # 创建/更新 SQLite 数据库并生成 Prisma Client
npm run db:seed  # 写入 admin/admin、会议室和示例预约
```

## 重要说明

- 本项目默认使用 SQLite：`DATABASE_URL="file:./dev.db"`，数据库文件位于 `prisma/dev.db`。
- `admin/admin` 仅用于本地演示，正式发布前必须修改。
- 完整架构计划保存在 `docs/architecture.md`。
