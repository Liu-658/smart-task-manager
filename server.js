/**
 * 智能任务管理系统 - Node.js + Express + Supabase
 * -----------------------------------------------------
 * 本地运行：node server.js
 * 部署：Vercel 会把这个文件当成一个函数运行（前端页面由 Express 一起托管）
 */

const path = require('path');
const fs = require('fs');
const express = require('express');
const { createClient } = require('@supabase/supabase-js');

/* 本地运行时读取 .env（Vercel 上用平台自己的环境变量，这段不会生效） */
try {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    fs.readFileSync(envPath, 'utf8')
      .split(/\r?\n/)
      .forEach(line => {
        const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
      });
  }
} catch (_) { /* 忽略 */ }

const app = express();
app.use(express.json());

/* ================= ① 数据库连接（密钥来自环境变量） ================= */
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';

let supabase = null;
if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
} else {
  console.warn('[警告] 没有读到 SUPABASE_URL / SUPABASE_ANON_KEY，接口会返回提示信息');
}

function dbReady(res) {
  if (supabase) return true;
  res.status(500).json({
    error: '服务端还没配置 Supabase 密钥，请检查 .env 或 Vercel 的 Environment Variables',
  });
  return false;
}

/* ================= ② 接口：查询任务列表 ================= */
// GET /api/tasks?priority=全部|高|中|低
app.get('/api/tasks', async (req, res) => {
  if (!dbReady(res)) return;

  const priority = req.query.priority;
  let query = supabase
    .from('tasks')
    .select('id,title,priority,completed,created_at')
    .order('created_at', { ascending: false }); // 按创建时间倒序

  if (priority && priority !== '全部' && priority !== 'all') {
    query = query.eq('priority', priority);
  }

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

/* ================= ③ 接口：新增任务 ================= */
app.post('/api/tasks', async (req, res) => {
  if (!dbReady(res)) return;

  const title = String(req.body?.title || '').trim();
  const priority = String(req.body?.priority || '中');

  if (!title) return res.status(400).json({ error: '任务标题不能为空' });
  if (!['高', '中', '低'].includes(priority)) {
    return res.status(400).json({ error: '优先级只能是 高 / 中 / 低' });
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert([{ title, priority, completed: false }])
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

/* ================= ④ 接口：切换完成状态 ================= */
app.patch('/api/tasks/:id', async (req, res) => {
  if (!dbReady(res)) return;

  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id 不合法' });

  const completed = Boolean(req.body?.completed);

  const { data, error } = await supabase
    .from('tasks')
    .update({ completed })
    .eq('id', id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

/* ================= ⑤ 接口：删除任务 ================= */
app.delete('/api/tasks/:id', async (req, res) => {
  if (!dbReady(res)) return;

  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id 不合法' });

  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

/* ================= ⑥ 托管前端页面 ================= */
app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

/* ================= ⑦ 本地启动（Vercel 上不会执行这段） ================= */
if (require.main === module) {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`本地服务已启动： http://localhost:${PORT}`);
    console.log(supabase ? '已连接 Supabase' : '未连接 Supabase（请检查 .env）');
  });
}

module.exports = app;
