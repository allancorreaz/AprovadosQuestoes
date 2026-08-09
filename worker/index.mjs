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
    if (url.pathname.startsWith("/api/")) {
      return handleApi(env, url);
    }
    return env.ASSETS.fetch(request);
  }
};

async function handleApi(env, url) {
  if (!env.DB) {
    return json({ error: "Banco D1 nao configurado." }, { status: 500 });
  }

  if (url.pathname === "/api/health") {
    return json({ ok: true, service: "aprovados-questoes-api" });
  }

  if (url.pathname === "/api/meta") {
    const [exams, questions, subjects, topics] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS total FROM exams").first(),
      env.DB.prepare("SELECT COUNT(*) AS total FROM questions").first(),
      env.DB.prepare("SELECT COUNT(DISTINCT subject) AS total FROM questions").first(),
      env.DB.prepare("SELECT COUNT(DISTINCT topic) AS total FROM questions").first()
    ]);

    return json({
      exams: Number(exams?.total ?? 0),
      questions: Number(questions?.total ?? 0),
      subjects: Number(subjects?.total ?? 0),
      topics: Number(topics?.total ?? 0)
    });
  }

  if (url.pathname === "/api/filters") {
    const [roles, exams, boards, subjects, topics, years, pairs] = await Promise.all([
      env.DB.prepare("SELECT name FROM roles ORDER BY name").all(),
      env.DB.prepare("SELECT title FROM exams ORDER BY year DESC, title").all(),
      env.DB.prepare("SELECT DISTINCT board FROM questions ORDER BY board").all(),
      env.DB.prepare("SELECT DISTINCT subject FROM questions ORDER BY subject").all(),
      env.DB.prepare("SELECT DISTINCT topic FROM questions ORDER BY topic").all(),
      env.DB.prepare("SELECT DISTINCT year FROM questions ORDER BY year DESC").all(),
      env.DB.prepare("SELECT DISTINCT subject, topic FROM questions ORDER BY subject, topic").all()
    ]);

    const subjectTopicMap = {};
    for (const row of pairs.results ?? []) {
      if (!subjectTopicMap[row.subject]) {
        subjectTopicMap[row.subject] = [];
      }
      subjectTopicMap[row.subject].push(row.topic);
    }

    return json({
      roles: roles.results.map((row) => row.name),
      exams: exams.results.map((row) => row.title),
      boards: boards.results.map((row) => row.board),
      subjects: subjects.results.map((row) => row.subject),
      topics: topics.results.map((row) => row.topic),
      years: years.results.map((row) => String(row.year)),
      subjectTopicMap
    });
  }

  if (url.pathname === "/api/questions") {
    const ids = splitParam(url, "ids");
    const limit = Math.min(Number(url.searchParams.get("limit") ?? "10"), 120);
    const filters = {
      roles: splitParam(url, "roles"),
      exams: splitParam(url, "exams"),
      boards: splitParam(url, "boards"),
      subjects: splitParam(url, "subjects"),
      topics: splitParam(url, "topics"),
      years: splitParam(url, "years")
    };

    const payload = ids.length > 0
      ? await getQuestionsByIds(env, ids)
      : await getQuestionsByFilters(env, filters, limit);

    return json({ questions: payload });
  }

  return json({ error: "Rota nao encontrada." }, { status: 404 });
}

function splitParam(url, key) {
  return (url.searchParams.get(key) ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

async function getQuestionsByFilters(env, filters, limit) {
  const where = [];
  const binds = [];

  if (filters.roles.length > 0) {
    const placeholders = filters.roles.map(() => "?").join(", ");
    where.push(`EXISTS (SELECT 1 FROM question_roles qr JOIN roles r ON r.id = qr.role_id WHERE qr.question_id = q.id AND r.name IN (${placeholders}))`);
    binds.push(...filters.roles);
  }

  if (filters.exams.length > 0) {
    const placeholders = filters.exams.map(() => "?").join(", ");
    where.push(`e.title IN (${placeholders})`);
    binds.push(...filters.exams);
  }

  if (filters.boards.length > 0) {
    const placeholders = filters.boards.map(() => "?").join(", ");
    where.push(`q.board IN (${placeholders})`);
    binds.push(...filters.boards);
  }

  if (filters.subjects.length > 0) {
    const placeholders = filters.subjects.map(() => "?").join(", ");
    where.push(`q.subject IN (${placeholders})`);
    binds.push(...filters.subjects);
  }

  if (filters.topics.length > 0) {
    const placeholders = filters.topics.map(() => "?").join(", ");
    where.push(`q.topic IN (${placeholders})`);
    binds.push(...filters.topics);
  }

  if (filters.years.length > 0) {
    const placeholders = filters.years.map(() => "?").join(", ");
    where.push(`q.year IN (${placeholders})`);
    binds.push(...filters.years.map((value) => Number(value)));
  }

  const sql = `
    SELECT q.*, e.title AS exam_title
    FROM questions q
    JOIN exams e ON e.id = q.exam_id
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY RANDOM()
    LIMIT ?
  `;

  const result = await env.DB.prepare(sql).bind(...binds, limit).all();
  return hydrateQuestions(env, result.results ?? []);
}

async function getQuestionsByIds(env, ids) {
  const placeholders = ids.map(() => "?").join(", ");
  const sql = `
    SELECT q.*, e.title AS exam_title
    FROM questions q
    JOIN exams e ON e.id = q.exam_id
    WHERE q.id IN (${placeholders})
  `;
  const result = await env.DB.prepare(sql).bind(...ids).all();
  return hydrateQuestions(env, result.results ?? []);
}

async function hydrateQuestions(env, questions) {
  if (questions.length === 0) {
    return [];
  }

  const ids = questions.map((question) => question.id);
  const placeholders = ids.map(() => "?").join(", ");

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
    examTitle: question.exam_title,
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
