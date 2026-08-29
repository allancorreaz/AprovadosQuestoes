const encoder = new TextEncoder();
const SESSION_COOKIE = "aq_session";
const SESSION_DAYS = 14;
const CURATED_EXAM_SQL = "'pf-superior', 'abin-superior', 'marinha-escola-naval', 'marinha-oficiais', 'exercito-oficiais', 'fab-oficiais'";

const json = (data, init = {}) => new Response(JSON.stringify(data, null, 2), {
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...(init.headers ?? {}) },
  ...init
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env, url);
      } catch (error) {
        console.error(error);
        return json({ error: "Erro interno ao processar a solicitação. Tente novamente em instantes." }, { status: 500 });
      }
    }
    return env.ASSETS.fetch(request);
  }
};

async function handleApi(request, env, url) {
  if (!env.DB) return json({ error: "Banco D1 não configurado." }, { status: 500 });
  if (url.pathname === "/api/health") return json({ ok: true, service: "aprovados-questoes-api" });
  if (url.pathname === "/api/meta") return getMeta(env);
  if (url.pathname === "/api/filters") return getFilters(env);
  if (url.pathname === "/api/questions") return getQuestions(request, env, url);
  if (url.pathname === "/api/auth/me") return json({ user: await currentUser(request, env) });
  if (url.pathname === "/api/auth/register" && request.method === "POST") return register(request, env);
  if (url.pathname === "/api/auth/login" && request.method === "POST") return login(request, env);
  if (url.pathname === "/api/auth/logout" && request.method === "POST") return logout(request, env);
  if (url.pathname === "/api/admin/users") return listUsers(request, env);
  return json({ error: "Rota não encontrada." }, { status: 404 });
}

async function getMeta(env) {
  const [exams, questions, subjects, topics] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total FROM exams WHERE id IN (${CURATED_EXAM_SQL})`).first(),
    env.DB.prepare(`SELECT COUNT(*) AS total FROM questions WHERE exam_id IN (${CURATED_EXAM_SQL})`).first(),
    env.DB.prepare(`SELECT COUNT(DISTINCT subject) AS total FROM questions WHERE exam_id IN (${CURATED_EXAM_SQL})`).first(),
    env.DB.prepare(`SELECT COUNT(DISTINCT topic) AS total FROM questions WHERE exam_id IN (${CURATED_EXAM_SQL})`).first()
  ]);
  return json({ exams: Number(exams?.total ?? 0), questions: Number(questions?.total ?? 0), subjects: Number(subjects?.total ?? 0), topics: Number(topics?.total ?? 0) });
}

async function getFilters(env) {
  const [roles, exams, boards, subjects, topics, years, pairs, availability] = await Promise.all([
    env.DB.prepare(`SELECT DISTINCT r.name FROM roles r JOIN question_roles qr ON qr.role_id = r.id JOIN questions q ON q.id = qr.question_id WHERE q.exam_id IN (${CURATED_EXAM_SQL}) ORDER BY r.name`).all(),
    env.DB.prepare(`SELECT title FROM exams WHERE id IN (${CURATED_EXAM_SQL}) ORDER BY year DESC, title`).all(),
    env.DB.prepare(`SELECT DISTINCT board FROM questions WHERE exam_id IN (${CURATED_EXAM_SQL}) ORDER BY board`).all(),
    env.DB.prepare(`SELECT DISTINCT subject FROM questions WHERE exam_id IN (${CURATED_EXAM_SQL}) ORDER BY subject`).all(),
    env.DB.prepare(`SELECT DISTINCT topic FROM questions WHERE exam_id IN (${CURATED_EXAM_SQL}) ORDER BY topic`).all(),
    env.DB.prepare(`SELECT DISTINCT year FROM questions WHERE exam_id IN (${CURATED_EXAM_SQL}) ORDER BY year DESC`).all(),
    env.DB.prepare(`SELECT DISTINCT subject, topic FROM questions WHERE exam_id IN (${CURATED_EXAM_SQL}) ORDER BY subject, topic`).all(),
    env.DB.prepare(`SELECT DISTINCT r.name AS role, e.title AS exam, q.board, q.subject, q.topic, q.year
      FROM questions q
      JOIN exams e ON e.id = q.exam_id
      JOIN question_roles qr ON qr.question_id = q.id
      JOIN roles r ON r.id = qr.role_id
      WHERE q.exam_id IN (${CURATED_EXAM_SQL})
      ORDER BY r.name, e.title, q.board, q.subject, q.topic, q.year`).all()
  ]);
  const subjectTopicMap = {};
  for (const row of pairs.results ?? []) addUnique(subjectTopicMap, row.subject, row.topic);
  const maps = buildFilterMaps(availability.results ?? []);
  return json({
    roles: roles.results.map((r) => r.name),
    exams: exams.results.map((r) => r.title),
    boards: boards.results.map((r) => r.board),
    subjects: subjects.results.map((r) => r.subject),
    topics: topics.results.map((r) => r.topic),
    years: years.results.map((r) => String(r.year)),
    subjectTopicMap,
    maps
  });
}

async function getQuestions(request, env, url) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Entre ou crie uma conta para gerar simulados e resolver questões." }, { status: 401 });
  const ids = splitParam(url, "ids");
  const limit = Math.min(Number(url.searchParams.get("limit") ?? "10"), 120);
  const filters = { roles: splitParam(url, "roles"), exams: splitParam(url, "exams"), boards: splitParam(url, "boards"), subjects: splitParam(url, "subjects"), topics: splitParam(url, "topics"), years: splitParam(url, "years") };
  const payload = ids.length ? await getQuestionsByIds(env, ids) : await getQuestionsByFilters(env, filters, limit);
  return json({ questions: payload });
}

function buildFilterMaps(rows) {
  const maps = { role: {}, exam: {}, board: {}, subject: {}, topic: {}, year: {} };
  for (const row of rows) {
    const record = { role: row.role, exam: row.exam, board: row.board, subject: row.subject, topic: row.topic, year: String(row.year) };
    for (const [key, value] of Object.entries(record)) {
      if (!value) continue;
      for (const [targetKey, targetValue] of Object.entries(record)) {
        if (key === targetKey || !targetValue) continue;
        addUnique(maps[key], value, targetValue);
      }
    }
  }
  return maps;
}
function addUnique(map, key, value) {
  map[key] ??= [];
  if (!map[key].includes(value)) map[key].push(value);
}

function splitParam(url, key) { return (url.searchParams.get(key) ?? "").split(",").map((v) => v.trim()).filter(Boolean); }

async function getQuestionsByFilters(env, filters, limit) {
  const where = [`q.exam_id IN (${CURATED_EXAM_SQL})`];
  const binds = [];
  addExistsFilter(where, binds, filters.roles, "EXISTS (SELECT 1 FROM question_roles qr JOIN roles r ON r.id = qr.role_id WHERE qr.question_id = q.id AND r.name IN (__))");
  addInFilter(where, binds, filters.exams, "e.title");
  addInFilter(where, binds, filters.boards, "q.board");
  addInFilter(where, binds, filters.subjects, "q.subject");
  addInFilter(where, binds, filters.topics, "q.topic");
  if (filters.years.length) addInFilter(where, binds, filters.years.map(Number), "q.year");
  const sql = `SELECT q.*, e.title AS exam_title FROM questions q JOIN exams e ON e.id = q.exam_id ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY RANDOM() LIMIT ?`;
  const result = await env.DB.prepare(sql).bind(...binds, limit).all();
  return hydrateQuestions(env, result.results ?? []);
}
function addInFilter(where, binds, values, field) { if (!values.length) return; where.push(`${field} IN (${values.map(() => "?").join(", ")})`); binds.push(...values); }
function addExistsFilter(where, binds, values, template) { if (!values.length) return; where.push(template.replace("__", values.map(() => "?").join(", "))); binds.push(...values); }
async function getQuestionsByIds(env, ids) { const sql = `SELECT q.*, e.title AS exam_title FROM questions q JOIN exams e ON e.id = q.exam_id WHERE q.id IN (${ids.map(() => "?").join(", ")}) AND q.exam_id IN (${CURATED_EXAM_SQL})`; const result = await env.DB.prepare(sql).bind(...ids).all(); return hydrateQuestions(env, result.results ?? []); }

async function hydrateQuestions(env, questions) {
  if (!questions.length) return [];
  const ids = questions.map((q) => q.id);
  const placeholders = ids.map(() => "?").join(", ");
  const [optionsResult, rolesResult] = await Promise.all([
    env.DB.prepare(`SELECT question_id, option_id, text FROM question_options WHERE question_id IN (${placeholders}) ORDER BY option_id`).bind(...ids).all(),
    env.DB.prepare(`SELECT qr.question_id, r.name FROM question_roles qr JOIN roles r ON r.id = qr.role_id WHERE qr.question_id IN (${placeholders}) ORDER BY r.name`).bind(...ids).all()
  ]);
  const optionsMap = groupRows(optionsResult.results ?? [], "question_id", (row) => ({ id: row.option_id, text: row.text }));
  const rolesMap = groupRows(rolesResult.results ?? [], "question_id", (row) => row.name);
  return questions.map((q) => ({ id: q.id, examId: q.exam_id, examTitle: q.exam_title, board: q.board, organization: q.organization, year: q.year, targetRoles: rolesMap.get(q.id) ?? [], subject: q.subject, topic: q.topic, subtopic: q.subtopic, difficulty: q.difficulty, statement: q.statement, options: optionsMap.get(q.id) ?? [], answer: q.answer, commentary: q.commentary, sourceLabel: q.source_label, sourceUrl: q.source_url }));
}
function groupRows(rows, key, mapFn) { const map = new Map(); for (const row of rows) { if (!map.has(row[key])) map.set(row[key], []); map.get(row[key]).push(mapFn(row)); } return map; }

async function register(request, env) {
  let step = "validar dados";
  try {
    const body = await request.json().catch(() => ({}));
    const email = normalizeEmail(body.email);
    const password = String(body.password ?? "");
    const name = String(body.name ?? "").trim();
    if (!email || !name) return json({ error: "Informe nome e e-mail." }, { status: 400 });
    if (!strongPassword(password)) return json({ error: "A senha precisa ter 10+ caracteres, maiúscula, minúscula, número e símbolo." }, { status: 400 });
    step = "verificar e-mail";
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
    if (existing) return json({ error: "Já existe uma conta com este e-mail." }, { status: 409 });
    step = "proteger senha";
    const salt = randomToken(16);
    const passwordHash = await hashPassword(password, salt);
    const role = env.ADMIN_EMAIL && normalizeEmail(env.ADMIN_EMAIL) === email ? "admin" : "user";
    const id = crypto.randomUUID();
    step = "salvar usuário";
    await env.DB.prepare("INSERT INTO users (id, name, email, password_hash, password_salt, role) VALUES (?, ?, ?, ?, ?, ?)").bind(id, name, email, passwordHash, salt, role).run();
    step = "criar sessão";
    return createSessionResponse(env, { id, name, email, role });
  } catch (error) {
    console.error("register failed", step, error);
    return json({ error: `Cadastro falhou ao ${step}.` }, { status: 500 });
  }
}

async function login(request, env) {
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  const password = String(body.password ?? "");
  const user = await env.DB.prepare("SELECT id, name, email, password_hash, password_salt, role FROM users WHERE email = ?").bind(email).first();
  if (!user || await hashPassword(password, user.password_salt) !== user.password_hash) return json({ error: "E-mail ou senha inválidos." }, { status: 401 });
  await env.DB.prepare("UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?").bind(user.id).run();
  return createSessionResponse(env, sanitizeUser(user));
}

async function logout(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (token) await env.DB.prepare("DELETE FROM user_sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  return json({ ok: true }, { headers: { "set-cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` } });
}

async function listUsers(request, env) {
  const user = await currentUser(request, env);
  if (user?.role !== "admin") return json({ error: "Acesso restrito ao administrador." }, { status: 403 });
  const result = await env.DB.prepare("SELECT id, name, email, role, created_at, last_login_at FROM users ORDER BY created_at DESC LIMIT 200").all();
  return json({ users: result.results ?? [] });
}

async function createSessionResponse(env, user) {
  const token = randomToken(32);
  const tokenHash = await sha256(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString();
  await env.DB.prepare("INSERT INTO user_sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)").bind(crypto.randomUUID(), user.id, tokenHash, expires).run();
  return json({ user: sanitizeUser(user) }, { headers: { "set-cookie": `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}` } });
}

async function currentUser(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare("SELECT u.id, u.name, u.email, u.role FROM user_sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > CURRENT_TIMESTAMP").bind(tokenHash).first();
  return row ? sanitizeUser(row) : null;
}

function sanitizeUser(user) { return { id: user.id, name: user.name, email: user.email, role: user.role }; }
function normalizeEmail(email) { return String(email ?? "").trim().toLowerCase(); }
function strongPassword(password) { return password.length >= 10 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password); }
function getCookie(request, name) { const cookies = request.headers.get("cookie") ?? ""; return cookies.split(";").map((v) => v.trim()).find((v) => v.startsWith(`${name}=`))?.slice(name.length + 1) ?? ""; }
function randomToken(bytes) { const data = new Uint8Array(bytes); crypto.getRandomValues(data); return [...data].map((b) => b.toString(16).padStart(2, "0")).join(""); }
async function sha256(value) { const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value)); return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
async function hashPassword(password, salt) { const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]); const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: 100000 }, key, 256); return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
