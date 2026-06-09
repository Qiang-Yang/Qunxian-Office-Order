# 会议室预约登记系统架构计划

## Summary

- 新建一个可上 GitHub 的会议室预约登记系统，采用 Next.js App Router + TypeScript + Tailwind/shadcn UI + Prisma + SQLite。
- 主界面是日历工作台，支持日视图、周视图、月视图，展示不同会议室在不同时间段的预约占用情况。
- 支持员工注册登录、默认管理员账号、会议室管理、预约创建/取消、历史记录、参会人员自由文本录入与自动入册。
- 本地一键运行优先，适合作为完整演示版项目发布到 GitHub。

## Key Changes

- 项目结构：使用 `src/app` 管理页面路由，`src/features` 拆分 calendar、bookings、rooms、auth、history、people 模块，`src/lib` 放数据库、会话、权限、日期工具。
- 鉴权：支持用户名/密码注册和登录；默认种子账号 `admin/admin`，角色分为 `ADMIN` 和 `EMPLOYEE`。
- 会议室：管理员可维护会议室名称、地址、容量、颜色、排序、启用状态；已有预约的会议室不硬删除，只停用。
- 预约：包含标题、会议室、开始时间、结束时间、预约人、参会人员、创建人、状态、取消原因、取消人、取消时间。
- 参会人员：创建或编辑预约时允许自由文本输入；提交后自动拆分、去重并写入人员名册；下次预约时在人员选择区平铺显示常用人员，可直接勾选，也可继续输入新人员。
- 人员名册：新增 `Person` 数据模型，字段包含姓名、使用次数、最近使用时间、创建时间；参会人员与预约通过关联表保存，避免只存一段文本导致后续无法统计和复用。
- 日历交互：默认周视图，按会议室横向分列、时间纵向排列；日视图适合当天排班，月视图展示每日预约摘要；支持日期跳转、会议室筛选、人员筛选、关键词搜索。
- 预约规则：无需审批，不支持周期会议；同一会议室的有效预约禁止时间重叠，冲突判断为 `existing.start < newEnd && existing.end > newStart`。
- 历史记录：展示所有已发生、已取消、未来预约；员工默认看自己创建的记录，管理员可看全部并按会议室、人员、时间、状态筛选。
- 取消预约：保留预约记录并标记为 `CANCELLED`，写入取消原因、取消人、取消时间，同时生成审计记录。
- 保存计划：执行阶段创建 `/Users/qiangyang/Software/Office-order/docs/architecture.md`，完整保存本计划内容，便于 GitHub 仓库说明和后续迭代。

## Public Interfaces / Types

- `User`: username、passwordHash、role、createdAt。
- `Room`: name、address、capacity、color、sortOrder、isActive。
- `Person`: name、usageCount、lastUsedAt、createdAt。
- `Booking`: title、roomId、startAt、endAt、organizerName、creatorId、status、cancelReason、cancelledById、cancelledAt。
- `BookingPerson`: bookingId、personId，用于保存一次预约中的参会人员。
- `BookingAudit`: bookingId、action、actorId、snapshot、createdAt。
- Server Actions：`register`、`login`、`logout`、`createBooking`、`updateBooking`、`cancelBooking`、`upsertRoom`、`deactivateRoom`、`searchPeople`、`upsertPeopleFromNames`。
- 核心视图：`/login`、`/register`、`/calendar`、`/history`、`/admin/rooms`、`/admin/users`。

## UX Plan

- 登录后直接进入 `/calendar`，顶部提供日/周/月切换、日期导航、会议室筛选、人员筛选、创建预约按钮。
- 点击空闲时间段打开预约抽屉，自动带入会议室和时间；点击已有预约打开详情抽屉。
- 参会人员输入区包含两部分：上方是自由文本输入框，支持中文逗号、英文逗号、空格或换行分隔；下方是平铺人员选择区，显示最近/常用人员，可多选。
- 人员选择区展示姓名标签，选中后加入当前预约；新输入的姓名提交后进入名册并更新使用次数。
- 冲突时在提交前提示具体冲突会议室、时间段和预约标题，不创建重复预约。
- 视觉风格采用之前确认的专业运营台方向：信息密度适中、清晰表格化、颜色用于区分会议室和状态，不做营销落地页。

## Test Plan

- 单元测试：预约冲突判断、日期范围计算、人员姓名拆分与去重、权限判断、取消状态转换。
- 集成测试：注册登录、默认管理员种子、创建预约、自动入册人员、下次勾选人员、取消预约、历史记录查询。
- E2E 测试：员工注册登录后创建预约；同会议室冲突预约被阻止；自由输入参会人员后再次预约可直接勾选；管理员新增会议室并在日历中出现；取消预约后历史记录保留。
- UI 验证：桌面和移动端检查日/周/月视图、预约抽屉、人员平铺选择、历史筛选、管理员会议室管理页面。
- GitHub 发布检查：README、本地启动说明、`.env.example`、Prisma seed、截图、lint/test/build CI。

## Assumptions

- 时区按 Asia/Shanghai 展示，数据库使用标准 DateTime 保存。
- v1 仅做本地 SQLite 演示，不接入邮箱、短信、企业微信或外部 OAuth。
- 默认管理员 `admin/admin` 仅用于演示，README 中明确提醒上线前修改。
- 参会人员不是登录用户目录，允许重名；v1 通过姓名文本复用，后续可升级为员工通讯录。
- 取消预约不释放历史审计，只让日历当前占用视图隐藏或弱化显示已取消记录。
