const HISTORY_KEY = "aprovados-questoes-history";
const SAVED_SESSIONS_KEY = "aprovados-questoes-saved-sessions";

const state = {
  filters: null,
  meta: null,
  library: [],
  sessionQuestions: [],
  showAnswers: false,
  timerHandle: null,
  currentSession: null,
  questionTimerStarts: new Map(),
  filterControls: {},
  activeDropdown: null
};

const elements = {
  roleFilter: document.querySelector("#role-filter"),
  examFilter: document.querySelector("#exam-filter"),
  boardFilter: document.querySelector("#board-filter"),
  subjectFilter: document.querySelector("#subject-filter"),
  topicFilter: document.querySelector("#topic-filter"),
  yearFilter: document.querySelector("#year-filter"),
  modeFilter: document.querySelector("#mode-filter"),
  countFilter: document.querySelector("#count-filter"),
  countValue: document.querySelector("#count-value"),
  sessionName: document.querySelector("#session-name"),
  questionList: document.querySelector("#question-list"),
  sessionSummary: document.querySelector("#session-summary"),
  sessionActions: document.querySelector("#session-actions"),
  sessionProgress: document.querySelector("#session-progress"),
  progressLabel: document.querySelector("#progress-label"),
  progressDetail: document.querySelector("#progress-detail"),
  progressBar: document.querySelector("#progress-bar"),
  metricTotal: document.querySelector("#metric-total"),
  metricExams: document.querySelector("#metric-exams"),
  metricSubjects: document.querySelector("#metric-subjects"),
  metricAccuracy: document.querySelector("#metric-accuracy"),
  metricReview: document.querySelector("#metric-review"),
  generateSession: document.querySelector("#generate-session"),
  resetFilters: document.querySelector("#reset-filters"),
  checkSession: document.querySelector("#check-session"),
  newSession: document.querySelector("#new-session"),
  showAnswers: document.querySelector("#show-answers"),
  template: document.querySelector("#question-template"),
  sessionTimer: document.querySelector("#session-timer"),
  sessionTargetTime: document.querySelector("#session-target-time"),
  sessionModeLabel: document.querySelector("#session-mode-label"),
  currentSessionName: document.querySelector("#current-session-name"),
  savedSessions: document.querySelector("#saved-sessions"),
  savedSessionTemplate: document.querySelector("#saved-session-template"),
  libraryList: document.querySelector("#library-list"),
  libraryItemTemplate: document.querySelector("#library-item-template")
};

bootstrap().catch((error) => {
  console.error(error);
  renderEmpty("Não consegui carregar a API do projeto. Verifique o Worker e o banco D1.");
  elements.sessionSummary.textContent = "API indisponível.";
});

async function bootstrap() {
  const [filters, meta, library] = await Promise.all([
    fetchJson("/api/filters"),
    fetchJson("/api/meta"),
    fetchJson("./library.json")
  ]);

  state.filters = filters;
  state.meta = meta;
  state.library = library.items ?? [];

  createFilterControls();
  attachEvents();
  refreshMetrics();
  renderSavedSessions();
  renderLibrary();
  renderEmpty("Gere seu primeiro bloco de estudo para começar.");
}

function createFilterControls() {
  state.filterControls.roles = createSearchableSelect(elements.roleFilter, state.filters.roles ?? [], "Selecione cargos", "Buscar cargo...");
  state.filterControls.exams = createSearchableSelect(elements.examFilter, state.filters.exams ?? [], "Selecione provas ou trilhas", "Buscar prova...");
  state.filterControls.boards = createSearchableSelect(elements.boardFilter, state.filters.boards ?? [], "Selecione bancas", "Buscar banca...");
  state.filterControls.subjects = createSearchableSelect(elements.subjectFilter, state.filters.subjects ?? [], "Selecione disciplinas", "Buscar disciplina...");
  state.filterControls.topics = createSearchableSelect(elements.topicFilter, state.filters.topics ?? [], "Selecione assuntos", "Buscar assunto...");
  state.filterControls.years = createSearchableSelect(elements.yearFilter, state.filters.years ?? [], "Selecione anos", "Buscar ano...");
  syncTopicOptions();
}

function createSearchableSelect(container, values, placeholder, searchPlaceholder) {
  const control = {
    container,
    values: [...values],
    selected: new Set(),
    placeholder,
    searchPlaceholder,
    searchTerm: "",
    allowedValues: null,
    shell: null,
    trigger: null,
    dropdown: null,
    summary: null,
    input: null,
    optionsNode: null
  };

  buildSelectShell(control);
  renderSearchableSelect(control);
  return control;
}

function buildSelectShell(control) {
  control.container.innerHTML = "";

  const shell = document.createElement("div");
  shell.className = "select-shell";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "select-trigger";
  trigger.innerHTML = `
    <span class="select-trigger-copy">
      <span class="select-placeholder"></span>
      <span class="select-summary"></span>
    </span>
    <span class="select-caret">▼</span>
  `;

  const dropdown = document.createElement("div");
  dropdown.className = "select-dropdown hidden";
  dropdown.innerHTML = `
    <input class="select-search-input" type="text" autocomplete="off">
    <div class="select-toolbar">
      <button type="button" class="ghost-button select-all-button">Selecionar visíveis</button>
      <button type="button" class="ghost-button clear-button">Limpar</button>
    </div>
    <div class="select-options"></div>
  `;

  shell.append(trigger, dropdown);
  control.container.appendChild(shell);

  control.shell = shell;
  control.trigger = trigger;
  control.dropdown = dropdown;
  control.summary = trigger.querySelector(".select-summary");
  control.placeholderNode = trigger.querySelector(".select-placeholder");
  control.input = dropdown.querySelector(".select-search-input");
  control.optionsNode = dropdown.querySelector(".select-options");

  control.placeholderNode.textContent = control.placeholder;
  control.input.placeholder = control.searchPlaceholder;

  trigger.addEventListener("click", () => toggleDropdown(control));
  control.input.addEventListener("input", () => {
    control.searchTerm = control.input.value.trim().toLocaleLowerCase("pt-BR");
    renderSearchableSelect(control);
  });

  dropdown.querySelector(".clear-button").addEventListener("click", () => {
    control.selected.clear();
    renderSearchableSelect(control);
    if (control === state.filterControls.subjects) {
      syncTopicOptions();
    }
  });

  dropdown.querySelector(".select-all-button").addEventListener("click", () => {
    const visibleValues = getVisibleValues(control);
    for (const value of visibleValues) {
      control.selected.add(value);
    }
    renderSearchableSelect(control);
    if (control === state.filterControls.subjects) {
      syncTopicOptions();
    }
  });
}

function renderSearchableSelect(control) {
  control.summary.innerHTML = "";

  const selectedValues = [...control.selected];
  if (selectedValues.length === 0) {
    const empty = document.createElement("span");
    empty.className = "select-placeholder";
    empty.textContent = "Nenhum item selecionado";
    control.summary.appendChild(empty);
  } else {
    const chips = selectedValues.slice(0, 2);
    for (const value of chips) {
      const chip = document.createElement("span");
      chip.className = "select-chip";
      chip.textContent = value;
      control.summary.appendChild(chip);
    }
    if (selectedValues.length > 2) {
      const count = document.createElement("span");
      count.className = "select-count";
      count.textContent = `+${selectedValues.length - 2}`;
      control.summary.appendChild(count);
    }
  }

  control.optionsNode.innerHTML = "";
  const visibleValues = getVisibleValues(control);

  if (visibleValues.length === 0) {
    const empty = document.createElement("div");
    empty.className = "select-empty";
    empty.textContent = "Nenhum resultado encontrado.";
    control.optionsNode.appendChild(empty);
    return;
  }

  for (const value of visibleValues) {
    const label = document.createElement("label");
    label.className = "select-option";
    const checked = control.selected.has(value);
    if (checked) {
      label.classList.add("checked");
    }
    label.innerHTML = `<input type="checkbox" value="${escapeHtml(value)}" ${checked ? "checked" : ""}><span>${escapeHtml(value)}</span>`;
    label.querySelector("input").addEventListener("change", (event) => {
      if (event.target.checked) {
        control.selected.add(value);
      } else {
        control.selected.delete(value);
      }
      renderSearchableSelect(control);
      if (control === state.filterControls.subjects) {
        syncTopicOptions();
      }
    });
    control.optionsNode.appendChild(label);
  }
}

function getVisibleValues(control) {
  const allowedSet = control.allowedValues ? new Set(control.allowedValues) : null;
  return control.values.filter((value) => {
    if (allowedSet && !allowedSet.has(value)) {
      return false;
    }
    if (!control.searchTerm) {
      return true;
    }
    return value.toLocaleLowerCase("pt-BR").includes(control.searchTerm);
  });
}

function toggleDropdown(control) {
  const willOpen = control.dropdown.classList.contains("hidden");
  closeAllDropdowns();
  if (willOpen) {
    control.dropdown.classList.remove("hidden");
    state.activeDropdown = control;
    setTimeout(() => control.input.focus(), 0);
  }
}

function closeAllDropdowns() {
  for (const control of Object.values(state.filterControls)) {
    control?.dropdown?.classList.add("hidden");
  }
  state.activeDropdown = null;
}

function syncTopicOptions() {
  const subjects = getSelected(state.filterControls.subjects);
  if (subjects.length === 0) {
    state.filterControls.topics.allowedValues = null;
    renderSearchableSelect(state.filterControls.topics);
    return;
  }

  const allowed = new Set();
  for (const subject of subjects) {
    for (const topic of state.filters.subjectTopicMap?.[subject] ?? []) {
      allowed.add(topic);
    }
  }

  for (const selected of [...state.filterControls.topics.selected]) {
    if (!allowed.has(selected)) {
      state.filterControls.topics.selected.delete(selected);
    }
  }

  state.filterControls.topics.allowedValues = [...allowed];
  renderSearchableSelect(state.filterControls.topics);
}

function attachEvents() {
  elements.countFilter.addEventListener("input", () => {
    elements.countValue.textContent = `${elements.countFilter.value} questões`;
  });

  elements.generateSession.addEventListener("click", generateSession);
  elements.resetFilters.addEventListener("click", resetFilters);
  elements.checkSession.addEventListener("click", checkSession);
  elements.newSession.addEventListener("click", generateSession);
  elements.showAnswers.addEventListener("click", toggleAnswers);

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".search-select")) {
      closeAllDropdowns();
    }
  });
}

async function generateSession() {
  const mode = elements.modeFilter.value;
  const limit = Number(elements.countFilter.value);
  const sessionName = elements.sessionName.value.trim() || defaultSessionName();
  let questions = [];

  if (mode === "review") {
    const history = getHistory();
    const ids = [...new Set(history.filter((entry) => !entry.correct).map((entry) => entry.questionId))];
    if (ids.length === 0) {
      renderEmpty("Você ainda não tem erros salvos para revisar.");
      elements.sessionSummary.textContent = "Resolva algumas questões e use a revisão depois.";
      elements.sessionActions.classList.add("hidden");
      elements.sessionProgress.classList.add("hidden");
      return;
    }
    const payload = await fetchJson(`/api/questions?ids=${encodeURIComponent(ids.slice(0, limit).join(","))}`);
    questions = payload.questions ?? [];
  } else {
    const params = new URLSearchParams({ limit: String(limit) });
    addMultiParam(params, "roles", getSelected(state.filterControls.roles));
    addMultiParam(params, "exams", getSelected(state.filterControls.exams));
    addMultiParam(params, "boards", getSelected(state.filterControls.boards));
    addMultiParam(params, "subjects", getSelected(state.filterControls.subjects));
    addMultiParam(params, "topics", getSelected(state.filterControls.topics));
    addMultiParam(params, "years", getSelected(state.filterControls.years));
    const payload = await fetchJson(`/api/questions?${params.toString()}`);
    questions = payload.questions ?? [];
  }

  if (questions.length === 0) {
    renderEmpty("Nenhuma questão foi encontrada com os filtros atuais.");
    elements.sessionSummary.textContent = "Ajuste os filtros e tente novamente.";
    elements.sessionActions.classList.add("hidden");
    elements.sessionProgress.classList.add("hidden");
    return;
  }

  state.currentSession = {
    id: crypto.randomUUID(),
    name: sessionName,
    mode,
    startedAt: Date.now(),
    targetTimeMs: getTargetTimeMs(mode, questions.length),
    filters: snapshotFilters(),
    count: questions.length,
    completed: false
  };

  state.sessionQuestions = questions;
  state.showAnswers = false;
  state.questionTimerStarts = new Map(questions.map((question) => [question.id, Date.now()]));
  elements.currentSessionName.textContent = sessionName;
  elements.sessionModeLabel.textContent = modeLabel(mode);
  elements.sessionTargetTime.textContent = formatDuration(state.currentSession.targetTimeMs);
  elements.showAnswers.textContent = "Mostrar gabarito";
  startTimers();
  renderSession();
}

function renderSession() {
  elements.questionList.className = "question-list";
  elements.questionList.innerHTML = "";

  for (const question of state.sessionQuestions) {
    const node = elements.template.content.firstElementChild.cloneNode(true);
    node.dataset.questionId = question.id;
    node.querySelector(".question-badges").textContent = `${question.organization} | ${question.board} | ${question.subject} | ${question.topic}`;
    node.querySelector(".question-title").textContent = `${question.targetRoles.join(" / ")} | ${question.examTitle} | ${question.year}`;
    node.querySelector(".question-id").textContent = question.id;
    node.querySelector(".question-statement").textContent = question.statement;
    node.querySelector(".question-timer").textContent = formatDuration(getQuestionElapsed(question.id));

    const optionsContainer = node.querySelector(".question-options");
    for (const option of question.options) {
      const label = document.createElement("label");
      label.className = "option";
      label.innerHTML = `<input type="radio" name="${question.id}" value="${option.id}"><span><strong>${option.id}.</strong> ${option.text}</span>`;
      label.querySelector("input").addEventListener("change", updateProgress);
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

  const selectedSubjects = [...new Set(state.sessionQuestions.map((question) => question.subject))];
  const selectedExams = [...new Set(state.sessionQuestions.map((question) => question.examTitle))];
  elements.sessionSummary.textContent = `${state.sessionQuestions.length} questões | ${selectedSubjects.join(", ")} | ${selectedExams.join(" + ")}`;
  elements.sessionActions.classList.remove("hidden");
  elements.sessionProgress.classList.remove("hidden");
  updateVisibleTimers();
  updateProgress();
}

function checkSession() {
  if (state.sessionQuestions.length === 0) return;

  const historyBatch = [];
  let correctCount = 0;

  for (const question of state.sessionQuestions) {
    const card = document.querySelector(`[data-question-id="${question.id}"]`);
    const selected = card.querySelector(`input[name="${question.id}"]:checked`);
    const selectedValue = selected ? selected.value : null;
    const isCorrect = selectedValue === question.answer;

    if (isCorrect) correctCount += 1;

    revealAnswer(card, question, selectedValue);
    historyBatch.push({
      questionId: question.id,
      correct: isCorrect,
      chosen: selectedValue,
      at: new Date().toISOString(),
      sessionName: state.currentSession?.name ?? "Sessão"
    });
  }

  persistHistory(historyBatch);
  refreshMetrics();

  const score = percentage(correctCount, state.sessionQuestions.length);
  const overtime = state.currentSession ? Math.max(0, Date.now() - state.currentSession.startedAt - state.currentSession.targetTimeMs) : 0;
  elements.sessionSummary.textContent = `Resultado: ${correctCount}/${state.sessionQuestions.length} acertos (${score}%).${overtime > 0 ? ` | excedeu ${formatDuration(overtime)}` : ""}`;

  if (state.currentSession) {
    state.currentSession.completed = true;
    state.currentSession.lastScore = score;
    state.currentSession.finishedAt = Date.now();
    saveSession(state.currentSession);
    renderSavedSessions();
  }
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
  if (state.sessionQuestions.length === 0) return;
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
  elements.metricSubjects.textContent = String(state.meta?.subjects ?? 0);
  elements.metricAccuracy.textContent = history.length === 0 ? "0%" : `${percentage(correctHistory, history.length)}%`;
  elements.metricReview.textContent = String(uniqueWrongIds.size);
}

function renderLibrary() {
  if (state.library.length === 0) {
    elements.libraryList.className = "library-grid empty-copy";
    elements.libraryList.textContent = "Nenhum arquivo aberto cadastrado ainda.";
    return;
  }

  elements.libraryList.className = "library-grid";
  elements.libraryList.innerHTML = "";
  for (const item of state.library) {
    const node = elements.libraryItemTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".library-badges").textContent = `${item.organization} | ${item.board || "Base aberta"} | ${item.year}`;
    node.querySelector(".library-type").textContent = item.type;
    node.querySelector(".library-title").textContent = item.title;
    node.querySelector(".library-description").textContent = item.description;
    const link = node.querySelector(".library-link");
    link.href = item.url;
    link.textContent = item.type === "PDF" ? "Baixar PDF" : "Abrir página";
    elements.libraryList.appendChild(node);
  }
}

function startTimers() {
  stopTimers();
  elements.sessionTimer.textContent = "00:00";
  state.timerHandle = window.setInterval(updateVisibleTimers, 1000);
}

function stopTimers() {
  if (state.timerHandle) {
    window.clearInterval(state.timerHandle);
    state.timerHandle = null;
  }
}

function updateVisibleTimers() {
  if (!state.currentSession) return;
  elements.sessionTimer.textContent = formatDuration(Date.now() - state.currentSession.startedAt);
  for (const node of document.querySelectorAll("[data-question-id]")) {
    const questionId = node.dataset.questionId;
    const timerNode = node.querySelector(".question-timer");
    if (timerNode) timerNode.textContent = formatDuration(getQuestionElapsed(questionId));
  }
}

function updateProgress() {
  if (!state.currentSession || state.sessionQuestions.length === 0) {
    elements.sessionProgress.classList.add("hidden");
    return;
  }

  const answered = state.sessionQuestions.filter((question) => document.querySelector(`input[name="${question.id}"]:checked`)).length;
  const total = state.sessionQuestions.length;
  elements.progressLabel.textContent = `${answered} de ${total} respondidas`;
  elements.progressDetail.textContent = answered === total ? "Sessão pronta para correção." : `Faltam ${total - answered} questões.`;
  elements.progressBar.style.width = `${Math.round((answered / total) * 100)}%`;
}

function getQuestionElapsed(questionId) {
  return Date.now() - (state.questionTimerStarts.get(questionId) ?? Date.now());
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function persistHistory(entries) {
  const history = getHistory();
  localStorage.setItem(HISTORY_KEY, JSON.stringify([...history, ...entries]));
}

function getSavedSessions() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_SESSIONS_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function saveSession(session) {
  const sessions = getSavedSessions().filter((item) => item.id !== session.id);
  sessions.unshift(session);
  localStorage.setItem(SAVED_SESSIONS_KEY, JSON.stringify(sessions.slice(0, 20)));
}

function renderSavedSessions() {
  const sessions = getSavedSessions();
  if (sessions.length === 0) {
    elements.savedSessions.className = "saved-list empty-copy";
    elements.savedSessions.textContent = "Nenhum simulado salvo ainda.";
    return;
  }

  elements.savedSessions.className = "saved-list";
  elements.savedSessions.innerHTML = "";
  for (const session of sessions) {
    const node = elements.savedSessionTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".saved-session-name").textContent = session.name;
    node.querySelector(".saved-session-meta").textContent = `${modeLabel(session.mode)} | ${session.count} questões | ${session.lastScore ?? "--"}%`;
    node.querySelector(".load-session-button").addEventListener("click", () => loadSavedSession(session));
    elements.savedSessions.appendChild(node);
  }
}

function loadSavedSession(session) {
  restoreFilters(session.filters);
  elements.sessionName.value = session.name;
  elements.modeFilter.value = session.mode;
  elements.countFilter.value = String(Math.min(Math.max(session.count, 5), 60));
  elements.countValue.textContent = `${elements.countFilter.value} questões`;
  generateSession();
}

function snapshotFilters() {
  return {
    roles: getSelected(state.filterControls.roles),
    exams: getSelected(state.filterControls.exams),
    boards: getSelected(state.filterControls.boards),
    subjects: getSelected(state.filterControls.subjects),
    topics: getSelected(state.filterControls.topics),
    years: getSelected(state.filterControls.years)
  };
}

function restoreFilters(filters) {
  for (const [key, values] of Object.entries(filters ?? {})) {
    if (state.filterControls[key]) {
      state.filterControls[key].selected = new Set(values);
      renderSearchableSelect(state.filterControls[key]);
    }
  }
  syncTopicOptions();
}

function resetFilters() {
  for (const control of Object.values(state.filterControls)) {
    control.selected.clear();
    control.searchTerm = "";
    control.input.value = "";
    control.allowedValues = control === state.filterControls.topics ? null : control.allowedValues;
    renderSearchableSelect(control);
  }
  elements.modeFilter.value = "practice";
  elements.sessionName.value = "";
  elements.countFilter.value = "10";
  elements.countValue.textContent = "10 questões";
  state.sessionQuestions = [];
  state.currentSession = null;
  stopTimers();
  closeAllDropdowns();
  elements.currentSessionName.textContent = "Nenhuma sessão iniciada";
  elements.sessionModeLabel.textContent = "-";
  elements.sessionTimer.textContent = "00:00";
  elements.sessionTargetTime.textContent = "-";
  elements.progressBar.style.width = "0%";
  elements.sessionProgress.classList.add("hidden");
  renderEmpty("Filtros limpos. Gere um novo bloco.");
  elements.sessionSummary.textContent = "Nenhum bloco gerado ainda.";
  elements.sessionActions.classList.add("hidden");
}

function renderEmpty(message) {
  elements.questionList.className = "question-list empty-state";
  elements.questionList.textContent = message;
}

function addMultiParam(params, key, values) {
  if (values.length > 0) params.set(key, values.join(","));
}

function getSelected(control) {
  return [...control.selected];
}

function modeLabel(mode) {
  return {
    practice: "Questões",
    exam: "Simulado",
    proof: "Prova",
    review: "Revisão"
  }[mode] ?? mode;
}

function defaultSessionName() {
  const selectedSubjects = getSelected(state.filterControls.subjects);
  const selectedExams = getSelected(state.filterControls.exams);
  if (selectedSubjects.length > 0) return `${modeLabel(elements.modeFilter.value)} - ${selectedSubjects.join(" + ")}`;
  if (selectedExams.length > 0) return `${modeLabel(elements.modeFilter.value)} - ${selectedExams[0]}`;
  return `${modeLabel(elements.modeFilter.value)} ${new Date().toLocaleDateString("pt-BR")}`;
}

function getTargetTimeMs(mode, questionCount) {
  const minutesPerQuestion = { practice: 2.5, exam: 3, proof: 3.5, review: 2 }[mode] ?? 3;
  return Math.round(questionCount * minutesPerQuestion * 60 * 1000);
}

function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function percentage(value, total) {
  return total === 0 ? 0 : Math.round((value / total) * 100);
}

async function fetchJson(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Falha ao carregar ${url}`);
  return response.json();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
