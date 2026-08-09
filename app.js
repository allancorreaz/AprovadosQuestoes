const state = {
  filters: null,
  meta: null,
  sessionQuestions: [],
  showAnswers: false
};

const STORAGE_KEY = "aprovados-questoes-history";

const elements = {
  roleFilter: document.querySelector("#role-filter"),
  boardFilter: document.querySelector("#board-filter"),
  subjectFilter: document.querySelector("#subject-filter"),
  topicFilter: document.querySelector("#topic-filter"),
  yearFilter: document.querySelector("#year-filter"),
  modeFilter: document.querySelector("#mode-filter"),
  countFilter: document.querySelector("#count-filter"),
  countValue: document.querySelector("#count-value"),
  questionList: document.querySelector("#question-list"),
  sessionSummary: document.querySelector("#session-summary"),
  sessionActions: document.querySelector("#session-actions"),
  metricTotal: document.querySelector("#metric-total"),
  metricExams: document.querySelector("#metric-exams"),
  metricAccuracy: document.querySelector("#metric-accuracy"),
  metricReview: document.querySelector("#metric-review"),
  generateSession: document.querySelector("#generate-session"),
  resetFilters: document.querySelector("#reset-filters"),
  checkSession: document.querySelector("#check-session"),
  newSession: document.querySelector("#new-session"),
  showAnswers: document.querySelector("#show-answers"),
  template: document.querySelector("#question-template")
};

bootstrap().catch((error) => {
  console.error(error);
  renderEmpty("Nao consegui carregar a API do projeto. Verifique se o Worker e o banco D1 foram configurados.");
  elements.sessionSummary.textContent = "API indisponivel.";
});

async function bootstrap() {
  const [filters, meta] = await Promise.all([fetchJson("/api/filters"), fetchJson("/api/meta")]);
  state.filters = filters;
  state.meta = meta;
  populateFilters();
  attachEvents();
  refreshMetrics();
  renderEmpty("Gere seu primeiro bloco de estudo para comecar.");
}

function attachEvents() {
  elements.countFilter.addEventListener("input", () => {
    elements.countValue.textContent = `${elements.countFilter.value} questoes`;
  });

  elements.generateSession.addEventListener("click", generateSession);
  elements.resetFilters.addEventListener("click", resetFilters);
  elements.checkSession.addEventListener("click", checkSession);
  elements.newSession.addEventListener("click", generateSession);
  elements.showAnswers.addEventListener("click", toggleAnswers);
}

function populateFilters() {
  fillSelect(elements.roleFilter, ["Todos", ...(state.filters.roles ?? [])]);
  fillSelect(elements.boardFilter, ["Todas", ...(state.filters.boards ?? [])]);
  fillSelect(elements.subjectFilter, ["Todas", ...(state.filters.subjects ?? [])]);
  fillSelect(elements.topicFilter, ["Todos", ...(state.filters.topics ?? [])]);
  fillSelect(elements.yearFilter, ["Todos", ...(state.filters.years ?? [])]);
}

function fillSelect(select, values) {
  select.innerHTML = "";
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  }
}

async function generateSession() {
  const mode = elements.modeFilter.value;
  const limit = Number(elements.countFilter.value);

  if (mode === "review") {
    const history = getHistory();
    const ids = [...new Set(history.filter((entry) => !entry.correct).map((entry) => entry.questionId))];
    if (ids.length === 0) {
      renderEmpty("Voce ainda nao tem erros salvos para revisar.");
      elements.sessionSummary.textContent = "Resolva algumas questoes e use a revisao depois.";
      elements.sessionActions.classList.add("hidden");
      return;
    }

    const payload = await fetchJson(`/api/questions?ids=${encodeURIComponent(ids.slice(0, limit).join(","))}`);
    state.sessionQuestions = payload.questions ?? [];
  } else {
    const params = new URLSearchParams({ limit: String(limit) });
    const mappings = [
      [elements.roleFilter.value, "Todos", "role"],
      [elements.boardFilter.value, "Todas", "board"],
      [elements.subjectFilter.value, "Todas", "subject"],
      [elements.topicFilter.value, "Todos", "topic"],
      [elements.yearFilter.value, "Todos", "year"]
    ];

    for (const [value, emptyLabel, key] of mappings) {
      if (value !== emptyLabel) {
        params.set(key, value);
      }
    }

    const payload = await fetchJson(`/api/questions?${params.toString()}`);
    state.sessionQuestions = payload.questions ?? [];
  }

  if (state.sessionQuestions.length === 0) {
    renderEmpty("Nenhuma questao foi encontrada com os filtros atuais.");
    elements.sessionSummary.textContent = "Ajuste os filtros e tente novamente.";
    elements.sessionActions.classList.add("hidden");
    return;
  }

  state.showAnswers = false;
  elements.showAnswers.textContent = "Mostrar gabarito";
  renderSession();
}

function renderSession() {
  elements.questionList.className = "question-list";
  elements.questionList.innerHTML = "";

  for (const question of state.sessionQuestions) {
    const node = elements.template.content.firstElementChild.cloneNode(true);
    node.dataset.questionId = question.id;
    node.querySelector(".question-badges").textContent = `${question.organization} | ${question.board} | ${question.subject} | ${question.topic}`;
    node.querySelector(".question-title").textContent = `${question.targetRoles.join(" / ")} | ${question.year}`;
    node.querySelector(".question-id").textContent = question.id;
    node.querySelector(".question-statement").textContent = question.statement;

    const optionsContainer = node.querySelector(".question-options");
    for (const option of question.options) {
      const label = document.createElement("label");
      label.className = "option";
      label.innerHTML = `<input type="radio" name="${question.id}" value="${option.id}"><span><strong>${option.id}.</strong> ${option.text}</span>`;
      optionsContainer.appendChild(label);
    }

    const commentary = node.querySelector(".question-commentary");
    commentary.textContent = question.commentary;
    node.querySelector(".toggle-commentary").addEventListener("click", () => commentary.classList.toggle("hidden"));

    if (state.showAnswers) {
      revealAnswer(node, question, null);
    }

    elements.questionList.appendChild(node);
  }

  const subjects = [...new Set(state.sessionQuestions.map((question) => question.subject))];
  elements.sessionSummary.textContent = `${state.sessionQuestions.length} questoes | ${subjects.join(", ")}`;
  elements.sessionActions.classList.remove("hidden");
}

function checkSession() {
  if (state.sessionQuestions.length === 0) {
    return;
  }

  const historyBatch = [];
  let correctCount = 0;

  for (const question of state.sessionQuestions) {
    const card = document.querySelector(`[data-question-id="${question.id}"]`);
    const selected = card.querySelector(`input[name="${question.id}"]:checked`);
    const selectedValue = selected ? selected.value : null;
    const isCorrect = selectedValue === question.answer;

    if (isCorrect) {
      correctCount += 1;
    }

    revealAnswer(card, question, selectedValue);
    historyBatch.push({
      questionId: question.id,
      correct: isCorrect,
      chosen: selectedValue,
      at: new Date().toISOString()
    });
  }

  persistHistory(historyBatch);
  refreshMetrics();
  elements.sessionSummary.textContent = `Resultado: ${correctCount}/${state.sessionQuestions.length} acertos (${percentage(correctCount, state.sessionQuestions.length)}%).`;
}

function revealAnswer(card, question, selectedValue) {
  const result = card.querySelector(".question-result");
  result.classList.remove("hidden", "correct", "incorrect");

  const selected = selectedValue ?? card.querySelector(`input[name="${question.id}"]:checked`)?.value ?? null;
  for (const optionNode of card.querySelectorAll(".option")) {
    const radio = optionNode.querySelector("input");
    optionNode.classList.remove("correct", "incorrect");
    if (radio.value === question.answer) {
      optionNode.classList.add("correct");
    } else if (selected && radio.value === selected) {
      optionNode.classList.add("incorrect");
    }
  }

  if (!selected) {
    result.textContent = `Sem resposta marcada. Gabarito: ${question.answer}.`;
    return;
  }

  if (selected === question.answer) {
    result.textContent = "Acertou.";
    result.classList.add("correct");
  } else {
    result.textContent = `Errou. Gabarito: ${question.answer}.`;
    result.classList.add("incorrect");
  }
}

function toggleAnswers() {
  if (state.sessionQuestions.length === 0) {
    return;
  }
  state.showAnswers = !state.showAnswers;
  elements.showAnswers.textContent = state.showAnswers ? "Ocultar gabarito" : "Mostrar gabarito";
  renderSession();
}

function refreshMetrics() {
  const history = getHistory();
  const correctHistory = history.filter((entry) => entry.correct).length;
  const uniqueWrongIds = new Set(history.filter((entry) => !entry.correct).map((entry) => entry.questionId));

  elements.metricTotal.textContent = String(state.meta?.questions ?? 0);
  elements.metricExams.textContent = String(state.meta?.exams ?? 0);
  elements.metricAccuracy.textContent = history.length === 0 ? "0%" : `${percentage(correctHistory, history.length)}%`;
  elements.metricReview.textContent = String(uniqueWrongIds.size);
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function persistHistory(entries) {
  const history = getHistory();
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...history, ...entries]));
}

function resetFilters() {
  elements.roleFilter.selectedIndex = 0;
  elements.boardFilter.selectedIndex = 0;
  elements.subjectFilter.selectedIndex = 0;
  elements.topicFilter.selectedIndex = 0;
  elements.yearFilter.selectedIndex = 0;
  elements.modeFilter.value = "practice";
  elements.countFilter.value = "10";
  elements.countValue.textContent = "10 questoes";
  state.sessionQuestions = [];
  renderEmpty("Filtros limpos. Gere um novo bloco.");
  elements.sessionSummary.textContent = "Nenhum bloco gerado ainda.";
  elements.sessionActions.classList.add("hidden");
}

function renderEmpty(message) {
  elements.questionList.className = "question-list empty-state";
  elements.questionList.textContent = message;
}

async function fetchJson(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Falha ao carregar ${url}`);
  }
  return response.json();
}

function percentage(value, total) {
  return Math.round((value / total) * 100);
}
