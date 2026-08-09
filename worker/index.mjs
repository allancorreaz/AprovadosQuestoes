const json = (data, init = {}) => new Response(JSON.stringify(data, null, 2), {
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  },
  ...init
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      return handleApi(request, env, url);
    }

    return env.ASSETS.fetch(request);
  }
};

async function handleApi(request, env, url) {
  if (!env.DB) {
    return json({ error: 'Banco D1 nao configurado.' }, { status: 500 });
  }

  if (url.pathname === '/api/health') {
    return json({ ok: true, service: 'aprovados-questoes-api' });
  }

  if (url.pathname === '/api/meta') {
    const exams = await env.DB.prepare('SELECT COUNT(*) AS total FROM exams').first();
    const questions = await env.DB.prepare('SELECT COUNT(*) AS total FROM questions').first();
    return json({ exams: Number(exams?.total ?? 0), questions: Number(questions?.total ?? 0) });
  }

  if (url.pathname === '/api/filters') {
    const [roles, boards, subjects, topics, years] = await Promise.all([
      env.DB.prepare('SELECT name FROM roles ORDER BY name').all(),
      env.DB.prepare('SELECT DISTINCT board FROM questions ORDER BY board').all(),
      env.DB.prepare('SELECT DISTINCT subject FROM questions ORDER BY subject').all(),
      env.DB.prepare('SELECT DISTINCT topic FROM questions ORDER BY topic').all(),
      env.DB.prepare('SELECT DISTINCT year FROM questions ORDER BY year DESC').all()
    ]);

    return json({
      roles: roles.results.map((row) => row.name),
      boards: boards.results.map((row) => row.board),
      subjects: subjects.results.map((row) => row.subject),
      topics: topics.results.map((row) => row.topic),
      years: years.results.map((row) => String(row.year))
    });
  }

  if (url.pathname === '/api/questions') {
    const ids = (url.searchParams.get('ids') ?? '').split(',').map((value) => value.trim()).filter(Boolean);
    const limit = Math.min(Number(url.searchParams.get('limit') ?? '10'), 50);
    const filters = {
      role: url.searchParams.get('role') || '',
      board: url.searchParams.get('board') || '',
      subject: url.searchParams.get('subject') || '',
      topic: url.searchParams.get('topic') || '',
      year: url.searchParams.get('year') || ''
    };

    const payload = ids.length > 0
      ? await getQuestionsByIds(env, ids)
      : await getQuestionsByFilters(env, filters, limit);

    return json({ questions: payload });
  }

  return json({ error: 'Rota nao encontrada.' }, { status: 404 });
}

async function getQuestionsByFilters(env, filters, limit) {
  const where = [];
  const binds = [];

  if (filters.role) {
    where.push('EXISTS (SELECT 1 FROM question_roles qr JOIN roles r ON r.id = qr.role_id WHERE qr.question_id = q.id AND r.name = ?)');
    binds.push(filters.role);
  }

  if (filters.board) {
    where.push('q.board = ?');
    binds.push(filters.board);
  }

  if (filters.subject) {
    where.push('q.subject = ?');
    binds.push(filters.subject);
  }

  if (filters.topic) {
    where.push('q.topic = ?');
    binds.push(filters.topic);
  }

  if (filters.year) {
    where.push('q.year = ?');
    binds.push(Number(filters.year));
  }

  const sql = `
    SELECT q.*
    FROM questions q
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY RANDOM()
    LIMIT ?
  `;

  const result = await env.DB.prepare(sql).bind(...binds, limit).all();
  return hydrateQuestions(env, result.results ?? []);
}

async function getQuestionsByIds(env, ids) {
  const placeholders = ids.map(() => '?').join(', ');
  const result = await env.DB.prepare(`SELECT * FROM questions WHERE id IN (${placeholders})`).bind(...ids).all();
  return hydrateQuestions(env, result.results ?? []);
}

async function hydrateQuestions(env, questions) {
  if (questions.length === 0) {
    return [];
  }

  const ids = questions.map((question) => question.id);
  const placeholders = ids.map(() => '?').join(', ');

  const [optionsResult, rolesResult] = await Promise.all([
    env.DB.prepare(`SELECT question_id, option_id, text FROM question_options WHERE question_id IN (${placeholders}) ORDER BY option_id`).bind(...ids).all(),
    env.DB.prepare(`SELECT qr.question_id, r.name FROM question_roles qr JOIN roles r ON r.id = qr.role_id WHERE qr.question_id IN (${placeholders}) ORDER BY r.name`).bind(...ids).all()
  ]);

  const optionsMap = new Map();
  for (const row of optionsResult.results ?? []) {
    if (!optionsMap.has(row.question_id)) {
      optionsMap.set(row.question_id, []);
    }
    optionsMap.get(row.question_id).push({ id: row.option_id, text: row.text });
  }

  const rolesMap = new Map();
  for (const row of rolesResult.results ?? []) {
    if (!rolesMap.has(row.question_id)) {
      rolesMap.set(row.question_id, []);
    }
    rolesMap.get(row.question_id).push(row.name);
  }

  return questions.map((question) => ({
    id: question.id,
    examId: question.exam_id,
    board: question.board,
    organization: question.organization,
    year: question.year,
    targetRoles: rolesMap.get(question.id) ?? [],
    subject: question.subject,
    topic: question.topic,
    subtopic: question.subtopic,
    difficulty: question.difficulty,
    statement: question.statement,
    options: optionsMap.get(question.id) ?? [],
    answer: question.answer,
    commentary: question.commentary
  }));
}
