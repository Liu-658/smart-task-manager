# 智能任务管理系统（练习二）

Node.js + Express 做后端接口，Supabase 存数据，浏览器页面操作，部署到 Vercel 后多人访问、数据共享不丢失。

## 功能

- 输入框 + 优先级下拉（高 / 中 / 低）添加任务
- 任务列表显示标题、优先级、完成状态
- 每条任务可切换「完成 / 未完成」、可删除
- 按优先级筛选（全部 / 高 / 中 / 低）
- 任务按创建时间倒序排列，已完成任务显示删除线
- 顶部显示总任务数、已完成数、完成率

## 项目结构

```
task-manager/
├── server.js            # Express 服务器：提供 API + 托管页面
├── package.json         # 依赖清单（express、@supabase/supabase-js）
├── vercel.json          # Vercel 部署配置（让 Express 跑成一个函数）
├── supabase.sql         # 建表 SQL（到 Supabase 里执行一次）
├── .env.example         # 密钥模板（复制成 .env 再填值）
└── public/
    └── index.html       # 前端页面
```

## 四步跑起来

### 1. 建表

打开 Supabase 项目 → 左侧 **SQL Editor** → New query → 把 `supabase.sql` 全文粘进去 → Run，看到 `Success. No rows returned` 就对了。
（如果弹出 “This query creates a table without enabling Row Level Security”，点 **Run without RLS**，课堂项目就这样。）

### 2. 填密钥

项目根目录把 `.env.example` 复制成 `.env`，填两行：

```
SUPABASE_URL=https://你的项目编号.supabase.co
SUPABASE_ANON_KEY=sb_publishable_开头的一长串
```

这两项在 Supabase 的 **Project Settings → API Keys** 里拿。

### 3. 本地运行

```bash
npm install
npm start
```

浏览器打开 http://localhost:3001 ，能添加、能勾完成、能删，就说明数据库通了。

### 4. 上线 Vercel

1. 代码推到 GitHub 仓库（Public）
2. Vercel → Add New → Project → 导入这个仓库
3. Framework Preset 选 **Other**（不用选 Node，`vercel.json` 已经写好）
4. Environment Variables 里加两条：`SUPABASE_URL`、`SUPABASE_ANON_KEY`，值同上
5. Deploy，等 1～2 分钟，拿到 `xxx.vercel.app` 网址

## 常见报错

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| `violates row-level security policy` | 表开了 RLS，anon key 没权限 | 到 SQL Editor 跑 `alter table public.tasks disable row level security;` |
| 页面能开，添加任务报 500 | Vercel 上没配环境变量 | Settings → Environment Variables 补上两条，再 Redeploy |
| 打开是 404 | Framework 选了别的预设 | 把 `vercel.json` 一起推上去，Preset 选 Other |
| 添加后刷新数据没了 | 请求打到了没配密钥的环境 | 检查 `.env` 是否被 `.gitignore` 忽略、Vercel 变量是否 Production 环境也勾选 |

## 接口说明

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/api/tasks?priority=全部\|高\|中\|低` | 查列表（倒序） |
| POST | `/api/tasks` | 新增，body 为 `{title, priority}` |
| PATCH | `/api/tasks/:id` | 切换完成，body 为 `{completed}` |
| DELETE | `/api/tasks/:id` | 删除 |
