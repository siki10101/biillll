// 常量、时间、plus.sqlite 与图表计算统一放在本文件；金额以“分”存储

export const THEME = {
  primary: '#F5A65B',
  background: '#FFF6EC',
  card: '#FBE9D7',
  surface: '#FFF9F2',
  text: '#4A382B',
  muted: '#A38F7C',
  income: '#7FAE8A',
  expense: '#D98577',
  line: '#F0DFCD'
};

export const TYPE_OPTIONS = [
  { value: 'expense', label: '支出' },
  { value: 'income', label: '收入' }
];

export const PERIOD_OPTIONS = [
  { value: 'day', label: '日' },
  { value: 'week', label: '周' },
  { value: 'month', label: '月' },
  { value: 'year', label: '年' },
  { value: 'custom', label: '自定义' }
];

export const FALLBACK_CATEGORY = '其他';

export const CHART_COLORS = [
  '#F5A65B', '#E8B98C', '#D98E73', '#C8A27C',
  '#8FAE8D', '#8BB3C2', '#D9A7A0', '#B9A48C',
  '#E8C07A', '#A7B6A1', '#D6B0A2', '#C9B7A0'
];

export const PIE_OPTIONS = {
  color: CHART_COLORS,
  padding: [8, 8, 8, 8],
  animation: false,
  dataLabel: false,
  legend: { show: false },
  extra: {
    pie: {
      activeOpacity: 0.5,
      activeRadius: 6,
      offsetAngle: 0,
      labelWidth: 15,
      border: true,
      borderWidth: 2,
      borderColor: THEME.surface
    }
  }
};

export const HELP_TIPS = [
  '在账单页点「记一笔」，填写金额、收支、分类、时间和备注后保存。',
  '点击账单可编辑；点击右侧删除图标可删除账单。',
  '搜索框可按备注或分类搜索；筛选可按收支类型和分类过滤。',
  '分类页分别管理支出、收入分类；「其他」作为默认分类，不能删除或改名。',
  '删除分类后，该分类下的账单会自动归入同类型的「其他」。',
  '统计页支持日、周、月、年和自定义时间段，可按周期前后切换。',
  '黑名单关键词为后续导入功能预留，当前不影响手动记账。',
  '导入功能暂未开放，导入日志仅保留表结构，不会生成记录。',
  '所有数据只保存在本机应用私有目录；卸载应用或清空账本后无法恢复。'
];

const DB_NAME = 'nuanzhang';
const DB_PATH = '_doc/nuanzhang.db';

const DEFAULT_CATEGORIES = [
  ...['餐饮', '交通', '购物', '居住', '日用', '学习', '娱乐', '医疗', '人情', '其他']
    .map((name) => [name, 'expense']),
  ...['工资', '奖金', '兼职', '投资收益', '红包', '其他']
    .map((name) => [name, 'income'])
];

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS bill (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tradeTime INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    category TEXT NOT NULL,
    remark TEXT NOT NULL DEFAULT '',
    channel TEXT NOT NULL DEFAULT 'manual',
    orderId TEXT NOT NULL DEFAULT '',
    createTime INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS category (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    UNIQUE (name, type)
  )`,
  `CREATE TABLE IF NOT EXISTS black_keyword (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    keyword TEXT NOT NULL UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS import_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    importTime INTEGER NOT NULL,
    source TEXT NOT NULL DEFAULT '',
    totalRow INTEGER NOT NULL DEFAULT 0,
    successRow INTEGER NOT NULL DEFAULT 0,
    skipRow INTEGER NOT NULL DEFAULT 0,
    dupRow INTEGER NOT NULL DEFAULT 0
  )`
];

// ---------- 时间与金额 ----------

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatDate(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatTime(ts = Date.now()) {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatDateTime(ts = Date.now()) {
  return `${formatDate(ts)} ${formatTime(ts)}`;
}

export function formatMoney(cents) {
  const n = Number(cents) || 0;
  const value = (Math.abs(n) / 100).toFixed(2);
  const parts = value.split('.');
  const integer = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${n < 0 ? '-' : ''}¥${integer}.${parts[1]}`;
}

// 输入框中的“元”转“分”
export function yuanToCents(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function centsToInput(cents) {
  return (Number(cents) / 100).toFixed(2);
}

export function parseDateTime(dateText, timeText) {
  const [y, m, d] = String(dateText).split('-').map(Number);
  const [hh, mm] = String(timeText).split(':').map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0).getTime();
}

function parseDateText(text) {
  const [y, m, d] = String(text || '').split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

function formatDayRange(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  const endYear = e.getFullYear() === s.getFullYear() ? '' : `${e.getFullYear()}年`;
  return `${s.getFullYear()}年${s.getMonth() + 1}月${s.getDate()}日 - ${endYear}${e.getMonth() + 1}月${e.getDate()}日`;
}

// 返回 [start, end)，自定义时间段包含结束日期当天
export function getPeriodRange(mode, anchor = Date.now(), customStart, customEnd) {
  if (mode === 'custom') {
    let start = parseDateText(customStart);
    let end = parseDateText(customEnd);
    if (Number.isNaN(start)) start = parseDateText(formatDate());
    if (Number.isNaN(end)) end = start;
    if (start > end) [start, end] = [end, start];
    const endDate = new Date(end);
    endDate.setDate(endDate.getDate() + 1);
    return {
      start,
      end: endDate.getTime(),
      label: `${formatDate(start)} 至 ${formatDate(end)}`
    };
  }

  const base = new Date(anchor);

  if (mode === 'week') {
    const offset = (base.getDay() + 6) % 7; // 周一为一周开始
    const startDate = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + 7);
    return {
      start: startDate.getTime(),
      end: endDate.getTime(),
      label: formatDayRange(startDate.getTime(), endDate.getTime() - 1)
    };
  }

  if (mode === 'month') {
    return {
      start: new Date(base.getFullYear(), base.getMonth(), 1).getTime(),
      end: new Date(base.getFullYear(), base.getMonth() + 1, 1).getTime(),
      label: `${base.getFullYear()}年${base.getMonth() + 1}月`
    };
  }

  if (mode === 'year') {
    return {
      start: new Date(base.getFullYear(), 0, 1).getTime(),
      end: new Date(base.getFullYear() + 1, 0, 1).getTime(),
      label: `${base.getFullYear()}年`
    };
  }

  const startDate = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const endDate = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1);
  return {
    start: startDate.getTime(),
    end: endDate.getTime(),
    label: formatDate(startDate.getTime())
  };
}

export function shiftPeriod(mode, anchor, step) {
  const d = new Date(anchor);
  if (mode === 'week') d.setDate(d.getDate() + step * 7);
  else if (mode === 'month') d.setMonth(d.getMonth() + step, 1);
  else if (mode === 'year') d.setFullYear(d.getFullYear() + step, 0, 1);
  else d.setDate(d.getDate() + step);
  return d.getTime();
}

// ---------- SQLite ----------

function sqlStr(value) {
  return `'${String(value == null ? '' : value).replace(/'/g, "''")}'`;
}

function checkType(type) {
  if (type !== 'income' && type !== 'expense') throw new Error('收支类型无效');
}

function checkCategoryName(name) {
  const value = String(name == null ? '' : name).trim();
  if (!value) throw new Error('请输入分类名称');
  if (value.length > 12) throw new Error('分类名称最多 12 个字');
  return value;
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof plus === 'undefined' || !plus.sqlite) {
      reject(new Error('请在 App-Plus 环境运行'));
      return;
    }
    if (plus.sqlite.isOpenDatabase({ name: DB_NAME, path: DB_PATH })) {
      resolve();
      return;
    }
    plus.sqlite.openDatabase({
      name: DB_NAME,
      path: DB_PATH,
      success: resolve,
      fail: reject
    });
  });
}

function dbExec(sql) {
  return new Promise((resolve, reject) => {
    plus.sqlite.executeSql({ name: DB_NAME, sql, success: resolve, fail: reject });
  });
}

function dbSelect(sql) {
  return new Promise((resolve, reject) => {
    plus.sqlite.selectSql({ name: DB_NAME, sql, success: resolve, fail: reject });
  });
}

function dbTransaction(operation) {
  return new Promise((resolve, reject) => {
    plus.sqlite.transaction({ name: DB_NAME, operation, success: resolve, fail: reject });
  });
}

async function transact(fn) {
  await dbTransaction('begin');
  try {
    const result = await fn();
    await dbTransaction('commit');
    return result;
  } catch (err) {
    try {
      await dbTransaction('rollback');
    } catch (e) {}
    throw err;
  }
}

let dbPromise = null;

// 数据库只初始化一次；失败时给出简易弹窗
export function initDatabase() {
  if (!dbPromise) {
    dbPromise = (async () => {
      await openDatabase();
      for (const sql of SCHEMA) await dbExec(sql);
      const rows = await dbSelect('SELECT COUNT(*) AS total FROM category');
      if (rows.length && Number(rows[0].total) === 0) {
        const values = DEFAULT_CATEGORIES
          .map(([name, type]) => `(${sqlStr(name)}, ${sqlStr(type)})`)
          .join(', ');
        await dbExec(`INSERT INTO category (name, type) VALUES ${values}`);
      }
    })().catch((err) => {
      dbPromise = null;
      console.error('数据库初始化失败', err);
      uni.showModal({
        title: '数据库初始化失败',
        content: '无法打开本地账本，请重启应用后重试。',
        showCancel: false,
        confirmText: '知道了'
      });
      throw err;
    });
  }
  return dbPromise;
}

// ---------- 分类 ----------

export function getCategories() {
  return dbSelect(
    "SELECT id, name, type FROM category ORDER BY type, CASE WHEN name = '其他' THEN 1 ELSE 0 END, id"
  );
}

export async function addCategory(name, type) {
  checkType(type);
  const value = checkCategoryName(name);
  const rows = await dbSelect(
    `SELECT id FROM category WHERE type = ${sqlStr(type)} AND name = ${sqlStr(value)} LIMIT 1`
  );
  if (rows.length) throw new Error('该分类已存在');
  await dbExec(`INSERT INTO category (name, type) VALUES (${sqlStr(value)}, ${sqlStr(type)})`);
}

export async function renameCategory(id, newName) {
  const value = checkCategoryName(newName);
  const rows = await dbSelect(`SELECT * FROM category WHERE id = ${Number(id)}`);
  if (!rows.length) throw new Error('分类不存在');
  const category = rows[0];
  if (category.name === FALLBACK_CATEGORY) throw new Error('「其他」不能改名');
  if (category.name === value) return;

  const duplicate = await dbSelect(
    `SELECT id FROM category WHERE type = ${sqlStr(category.type)} AND name = ${sqlStr(value)} AND id <> ${Number(id)} LIMIT 1`
  );
  if (duplicate.length) throw new Error('该分类已存在');

  await transact(async () => {
    await dbExec(`UPDATE category SET name = ${sqlStr(value)} WHERE id = ${Number(id)}`);
    await dbExec(
      `UPDATE bill SET category = ${sqlStr(value)} WHERE type = ${sqlStr(category.type)} AND category = ${sqlStr(category.name)}`
    );
  });
}

export async function deleteCategory(id) {
  const rows = await dbSelect(`SELECT * FROM category WHERE id = ${Number(id)}`);
  if (!rows.length) throw new Error('分类不存在');
  const category = rows[0];
  if (category.name === FALLBACK_CATEGORY) throw new Error('「其他」不能删除');

  await transact(async () => {
    await dbExec(
      `INSERT OR IGNORE INTO category (name, type) VALUES (${sqlStr(FALLBACK_CATEGORY)}, ${sqlStr(category.type)})`
    );
    await dbExec(
      `UPDATE bill SET category = ${sqlStr(FALLBACK_CATEGORY)} WHERE type = ${sqlStr(category.type)} AND category = ${sqlStr(category.name)}`
    );
    await dbExec(`DELETE FROM category WHERE id = ${Number(id)}`);
  });
}

// ---------- 账单 ----------

function normalizeBill(bill) {
  checkType(bill.type);
  const amount = Number(bill.amount);
  const category = String(bill.category == null ? '' : bill.category).trim();
  if (!Number.isInteger(amount) || amount <= 0) throw new Error('金额无效');
  if (!category) throw new Error('请选择分类');
  const time = Number(bill.tradeTime);
  return {
    tradeTime: Number.isFinite(time) ? Math.trunc(time) : Date.now(),
    amount,
    type: bill.type,
    category,
    remark: String(bill.remark == null ? '' : bill.remark).trim()
  };
}

export function getBills(filters = {}) {
  const clauses = [];
  if (filters.type === 'income' || filters.type === 'expense') {
    clauses.push(`type = ${sqlStr(filters.type)}`);
  }
  if (filters.category) {
    clauses.push(`category = ${sqlStr(filters.category)}`);
  }
  const keyword = String(filters.keyword == null ? '' : filters.keyword).trim();
  if (keyword) {
    const like = `%${keyword.replace(/[\\%_]/g, '\\$&')}%`;
    clauses.push(
      `(remark LIKE ${sqlStr(like)} ESCAPE '\\' OR category LIKE ${sqlStr(like)} ESCAPE '\\')`
    );
  }
  const where = clauses.length ? ` WHERE ${clauses.join(' AND ')}` : '';
  return dbSelect(`SELECT * FROM bill${where} ORDER BY tradeTime DESC, id DESC`);
}

export async function addBill(bill) {
  const data = normalizeBill(bill);
  const now = Date.now();
  await dbExec(
    `INSERT INTO bill (tradeTime, amount, type, category, remark, channel, orderId, createTime)
     VALUES (${data.tradeTime}, ${data.amount}, ${sqlStr(data.type)}, ${sqlStr(data.category)},
       ${sqlStr(data.remark)}, 'manual', '', ${now})`
  );
}

export async function updateBill(id, bill) {
  const data = normalizeBill(bill);
  await dbExec(
    `UPDATE bill SET tradeTime = ${data.tradeTime}, amount = ${data.amount}, type = ${sqlStr(data.type)},
       category = ${sqlStr(data.category)}, remark = ${sqlStr(data.remark)}, channel = 'manual', orderId = ''
     WHERE id = ${Number(id)}`
  );
}

export async function deleteBill(id) {
  await dbExec(`DELETE FROM bill WHERE id = ${Number(id)}`);
}

// ---------- 黑名单关键词、导入日志、清空账本 ----------

export function getBlackKeywords() {
  return dbSelect('SELECT id, keyword FROM black_keyword ORDER BY id DESC');
}

export async function addBlackKeyword(keyword) {
  const value = String(keyword == null ? '' : keyword).trim();
  if (!value) throw new Error('请输入关键词');
  if (value.length > 20) throw new Error('关键词最多 20 个字');
  const rows = await dbSelect(
    `SELECT id FROM black_keyword WHERE keyword = ${sqlStr(value)} LIMIT 1`
  );
  if (rows.length) throw new Error('该关键词已存在');
  await dbExec(`INSERT INTO black_keyword (keyword) VALUES (${sqlStr(value)})`);
}

export async function deleteBlackKeyword(id) {
  await dbExec(`DELETE FROM black_keyword WHERE id = ${Number(id)}`);
}

// 导入日志只读查询，不提供写入函数
export function getImportLogs() {
  return dbSelect('SELECT * FROM import_log ORDER BY importTime DESC, id DESC');
}

export function clearAllBills() {
  return dbExec('DELETE FROM bill');
}

// ---------- 统计 ----------

export async function queryStats(start, end) {
  const summaries = await dbSelect(
    `SELECT type, SUM(amount) AS total FROM bill
     WHERE tradeTime >= ${Number(start)} AND tradeTime < ${Number(end)} GROUP BY type`
  );

  let income = 0;
  let expense = 0;
  summaries.forEach((row) => {
    if (row.type === 'income') income = Number(row.total) || 0;
    else if (row.type === 'expense') expense = Number(row.total) || 0;
  });

  const expenseRows = await dbSelect(
    `SELECT category, SUM(amount) AS total FROM bill
     WHERE type = 'expense' AND tradeTime >= ${Number(start)} AND tradeTime < ${Number(end)}
     GROUP BY category ORDER BY total DESC, category ASC`
  );

  const pieRows = expenseRows.map((row, index) => {
    const amount = Number(row.total) || 0;
    return {
      name: row.category,
      amount,
      percent: expense ? Number(((amount / expense) * 100).toFixed(1)) : 0,
      color: CHART_COLORS[index % CHART_COLORS.length]
    };
  });

  return {
    income,
    expense,
    balance: income - expense,
    pieRows,
    // uCharts 饼图数据结构，金额单位为元
    chartData: {
      series: [
        {
          data: pieRows.map((row) => ({
            name: row.name,
            value: Number((row.amount / 100).toFixed(2))
          }))
        }
      ]
    }
  };
}
