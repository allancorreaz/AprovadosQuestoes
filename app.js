const HISTORY_KEY = "aprovados-questoes-history";
const SAVED_SESSIONS_KEY = "aprovados-questoes-saved-sessions";
const DRAFT_KEY = "aprovados-questoes-active-session";
const NOTES_KEY = "aprovados-questoes-question-notes";

const state = {
  filters: null,
  meta: null,
  library: [],
  news: [],
  newsArea: "all",
  user: null,
  sessionQuestions: [],
  showAnswers: false,
  timerHandle: null,
  currentSession: null,
  questionTimerStarts: new Map(),
  selectedAnswers: new Map(),
  activeQuestionId: null,
  revealedQuestionIds: new Set(),
  questionNotes: new Map(),
  filterControls: {}
};

const $ = (selector) => document.querySelector(selector);
const elements = {
  menuToggle: $("#menu-toggle"), mobileScrim: $("#mobile-scrim"), mobilePlannerToggle: $("#mobile-planner-toggle"), sectionNav: $("#section-nav"), heroStart: $("#hero-start"), newsFilters: $("#news-filters"),
  roleFilter: $("#role-filter"), examFilter: $("#exam-filter"), boardFilter: $("#board-filter"), subjectFilter: $("#subject-filter"), topicFilter: $("#topic-filter"), yearFilter: $("#year-filter"),
  modeFilter: $("#mode-filter"), countFilter: $("#count-filter"), countValue: $("#count-value"), sessionName: $("#session-name"), questionList: $("#question-list"), sessionSummary: $("#session-summary"),
  sessionActions: $("#session-actions"), questionNav: $("#question-nav"), sessionProgress: $("#session-progress"), progressLabel: $("#progress-label"), progressDetail: $("#progress-detail"), progressBar: $("#progress-bar"),
  metricTotal: $("#metric-total"), metricExams: $("#metric-exams"), metricSubjects: $("#metric-subjects"), metricAccuracy: $("#metric-accuracy"), metricReview: $("#metric-review"),
  generateSession: $("#generate-session"), resetFilters: $("#reset-filters"), checkSession: $("#check-session"), newSession: $("#new-session"), showAnswers: $("#show-answers"), pauseSession: $("#pause-session"), exitFocus: $("#exit-focus"),
  template: $("#question-template"), sessionTimer: $("#session-timer"), sessionTargetTime: $("#session-target-time"), sessionModeLabel: $("#session-mode-label"), currentSessionName: $("#current-session-name"),
  savedSessions: $("#saved-sessions"), savedSessionTemplate: $("#saved-session-template"), libraryList: $("#library-list"), newsList: $("#news-list"), resourceTemplate: $("#resource-template"),
  userStatus: $("#user-status"), openLogin: $("#open-login"), openRegister: $("#open-register"), logoutButton: $("#logout-button"), adminButton: $("#admin-button"),
  authDialog: $("#auth-dialog"), authForm: $("#auth-form"), authMode: $("#auth-mode"), authTitle: $("#auth-title"), authKicker: $("#auth-kicker"), authName: $("#auth-name"), authEmail: $("#auth-email"), authPassword: $("#auth-password"), authMessage: $("#auth-message"), nameField: $("#name-field"), submitAuth: $("#submit-auth"), closeAuth: $("#close-auth"),
  adminDialog: $("#admin-dialog"), closeAdmin: $("#close-admin"), adminUsers: $("#admin-users")
};

bootstrap().catch((error) => {
  console.error(error);
  renderEmpty("Não consegui carregar a API do projeto. Verifique o Worker e o banco D1.");
  elements.sessionSummary.textContent = "API indisponível.";
});

async function bootstrap() {
  const [filters, meta, library, news, me] = await Promise.all([
    fetchJson("/api/filters"), fetchJson("/api/meta"), fetchJson("./library.json"), fetchJson("./news.json"), fetchJson("/api/auth/me").catch(() => ({ user: null }))
  ]);
  state.filters = filters;
  state.meta = meta;
  state.library = library.items ?? [];
  state.news = news.items ?? [];
  state.user = me.user ?? null;
  createFilterControls();
  attachEvents();
  refreshMetrics();
  renderAuthState();
  renderSavedSessions();
  renderResources(elements.libraryList, state.library);
  renderNewsFilters();
  renderResources(elements.newsList, getFilteredNews());
  await restoreDraft();
  if (!state.currentSession) renderEmpty("Gere seu primeiro bloco de estudo para começar.");
}

function createFilterControls() {
  state.filterControls.roles = createSearchableSelect("roles", elements.roleFilter, state.filters.roles ?? [], "Selecione cargos", "Buscar cargo...");
  state.filterControls.exams = createSearchableSelect("exams", elements.examFilter, state.filters.exams ?? [], "Selecione provas ou trilhas", "Buscar prova...");
  state.filterControls.boards = createSearchableSelect("boards", elements.boardFilter, state.filters.boards ?? [], "Selecione bancas", "Buscar banca...");
  state.filterControls.subjects = createSearchableSelect("subjects", elements.subjectFilter, state.filters.subjects ?? [], "Selecione disciplinas", "Buscar disciplina...");
  state.filterControls.topics = createSearchableSelect("topics", elements.topicFilter, state.filters.topics ?? [], "Selecione assuntos", "Buscar assunto...");
  state.filterControls.years = createSearchableSelect("years", elements.yearFilter, state.filters.years ?? [], "Selecione anos", "Buscar ano...");
  applyFilterAvailability();
}

function createSearchableSelect(key, container, values, placeholder, searchPlaceholder) {
  const control = { key, container, values: [...values], selected: new Set(), placeholder, searchPlaceholder, searchTerm: "", allowedValues: null };
  container.innerHTML = `<div class="select-shell"><button type="button" class="select-trigger"><span class="select-trigger-copy"><span class="select-placeholder"></span><span class="select-summary"></span></span><span class="select-caret">&#9662;</span></button><div class="select-dropdown hidden"><div class="select-dropdown-head"><strong>Filtrar</strong><button type="button" class="select-close-button" aria-label="Fechar seleção">&times;</button></div><input class="select-search-input" autocomplete="off"><div class="select-toolbar"><button type="button" class="ghost-button select-all-button">Selecionar visíveis</button><button type="button" class="ghost-button clear-button">Limpar</button></div><div class="select-options"></div></div></div>`;
  Object.assign(control, { trigger: container.querySelector(".select-trigger"), dropdown: container.querySelector(".select-dropdown"), placeholderNode: container.querySelector(".select-placeholder"), summary: container.querySelector(".select-summary"), input: container.querySelector(".select-search-input"), optionsNode: container.querySelector(".select-options"), closeButton: container.querySelector(".select-close-button") });
  control.placeholderNode.textContent = placeholder;
  control.input.placeholder = searchPlaceholder;
  control.trigger.addEventListener("click", () => { if (!requireAuth("Entre para usar os filtros e montar seu simulado.")) return; toggleDropdown(control); });
  control.closeButton.addEventListener("click", closeAllDropdowns);
  control.input.addEventListener("input", () => { control.searchTerm = control.input.value.trim().toLocaleLowerCase("pt-BR"); renderSearchableSelect(control); });
  container.querySelector(".clear-button").addEventListener("click", () => { control.selected.clear(); renderSearchableSelect(control); applyFilterAvailability(); });
  container.querySelector(".select-all-button").addEventListener("click", () => { getVisibleValues(control).forEach((value) => control.selected.add(value)); renderSearchableSelect(control); applyFilterAvailability(); });
  renderSearchableSelect(control);
  return control;
}

function renderSearchableSelect(control) {
  control.summary.innerHTML = "";
  const selected = [...control.selected];
  if (!selected.length) control.summary.innerHTML = `<span class="select-placeholder">Nenhum item selecionado</span>`;
  selected.slice(0, 2).forEach((value) => { const chip = document.createElement("span"); chip.className = "select-chip"; chip.textContent = value; control.summary.appendChild(chip); });
  if (selected.length > 2) { const count = document.createElement("span"); count.className = "select-count"; count.textContent = `+${selected.length - 2}`; control.summary.appendChild(count); }
  control.optionsNode.innerHTML = "";
  const values = getVisibleValues(control);
  if (!values.length) { control.optionsNode.innerHTML = `<div class="select-empty">Nenhum resultado encontrado.</div>`; return; }
  values.forEach((value) => {
    const label = document.createElement("label");
    label.className = `select-option${control.selected.has(value) ? " checked" : ""}`;
    label.innerHTML = `<input type="checkbox" ${control.selected.has(value) ? "checked" : ""}><span>${escapeHtml(value)}</span>`;
    label.querySelector("input").addEventListener("change", (event) => { event.target.checked ? control.selected.add(value) : control.selected.delete(value); renderSearchableSelect(control); applyFilterAvailability(); });
    control.optionsNode.appendChild(label);
  });
}

function getVisibleValues(control) {
  const allowed = control.allowedValues ? new Set(control.allowedValues) : null;
  return control.values.filter((value) => (!allowed || allowed.has(value)) && (!control.searchTerm || value.toLocaleLowerCase("pt-BR").includes(control.searchTerm)));
}
function toggleDropdown(control) { const open = control.dropdown.classList.contains("hidden"); closeAllDropdowns(); if (open) { control.dropdown.classList.remove("hidden"); setTimeout(() => control.input.focus(), 0); } }
function closeAllDropdowns() { Object.values(state.filterControls).forEach((control) => control?.dropdown?.classList.add("hidden")); }
function applyFilterAvailability() {
  const controls = state.filterControls;
  const targetMap = { roles: "role", exams: "exam", boards: "board", subjects: "subject", topics: "topic", years: "year" };
  const sourceMap = { roles: "role", exams: "exam", boards: "board", subjects: "subject", topics: "topic", years: "year" };
  for (const [targetKey, control] of Object.entries(controls)) {
    let allowed = null;
    for (const [sourceKey, sourceControl] of Object.entries(controls)) {
      if (sourceKey === targetKey) continue;
      const selected = getSelected(sourceControl);
      if (!selected.length) continue;
      const sourceName = sourceMap[sourceKey];
      const targetName = targetMap[targetKey];
      const fromSource = new Set();
      selected.forEach((value) => (state.filters.maps?.[sourceName]?.[value] ?? []).forEach((item) => fromSource.add(String(item))));
      allowed = allowed ? intersectSets(allowed, fromSource) : fromSource;
    }
    control.allowedValues = allowed ? [...allowed] : null;
    [...control.selected].forEach((value) => { if (control.allowedValues && !control.allowedValues.includes(String(value))) control.selected.delete(value); });
    renderSearchableSelect(control);
  }
}
function intersectSets(a, b) { return new Set([...a].filter((value) => b.has(value))); }


function attachEvents() {
  elements.countFilter.addEventListener("input", () => elements.countValue.textContent = `${elements.countFilter.value} questões`);
  elements.generateSession.addEventListener("click", generateSession);
  elements.heroStart?.addEventListener("click", () => {
    if (window.innerWidth <= 820 && !document.body.classList.contains("planner-open")) { toggleMobilePlanner(); return; }
    document.getElementById("study-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!state.user) openAuth("login", "Entre para montar simulados e resolver questões.");
  });
  elements.resetFilters.addEventListener("click", resetFilters);
  elements.checkSession.addEventListener("click", checkSession);
  elements.newSession.addEventListener("click", generateSession);
  elements.showAnswers.addEventListener("click", toggleAnswers);
  elements.pauseSession.addEventListener("click", togglePause);
  elements.exitFocus.addEventListener("click", exitFocusMode);
  elements.openLogin.addEventListener("click", () => openAuth("login"));
  elements.openRegister.addEventListener("click", () => openAuth("register"));
  elements.closeAuth.addEventListener("click", () => elements.authDialog.close());
  elements.authForm.addEventListener("submit", submitAuth);
  elements.logoutButton.addEventListener("click", logout);
  elements.adminButton.addEventListener("click", openAdmin);
  elements.closeAdmin.addEventListener("click", () => elements.adminDialog.close());
  document.addEventListener("click", (event) => { if (!event.target.closest(".search-select")) closeAllDropdowns(); });
  elements.menuToggle?.addEventListener("click", toggleMobileMenu);
  elements.mobileScrim?.addEventListener("click", closeMobileMenu);
  elements.mobilePlannerToggle?.addEventListener("click", toggleMobilePlanner);
  elements.sectionNav?.addEventListener("click", handleSectionNav);
  elements.newsFilters?.addEventListener("click", handleNewsFilter);
  window.addEventListener("resize", () => { if (window.innerWidth > 820) closeMobileMenu(); });
  window.addEventListener("scroll", markActiveSection, { passive: true });
  window.addEventListener("beforeunload", persistDraft);
  window.addEventListener("hashchange", syncFocusMode);
  markActiveSection();
  syncFocusMode();
}

function toggleMobileMenu() {
  const open = !document.body.classList.contains("nav-open");
  document.body.classList.toggle("nav-open", open);
  elements.menuToggle?.setAttribute("aria-expanded", String(open));
  elements.menuToggle?.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
}
function closeMobileMenu() {
  document.body.classList.remove("nav-open");
  elements.menuToggle?.setAttribute("aria-expanded", "false");
  elements.menuToggle?.setAttribute("aria-label", "Abrir menu");
}
function toggleMobilePlanner() {
  const open = !document.body.classList.contains("planner-open");
  document.body.classList.toggle("planner-open", open);
  elements.mobilePlannerToggle?.setAttribute("aria-expanded", String(open));
  if (open) document.getElementById("study-planner")?.scrollIntoView({ behavior: "smooth", block: "start" });
}
function handleSectionNav(event) {
  const button = event.target.closest("[data-target]");
  if (!button) return;
  const section = document.getElementById(button.dataset.target);
  if (!section) return;
  section.scrollIntoView({ behavior: "smooth", block: "start" });
  closeMobileMenu();
  markActiveSection(button.dataset.target);
}
function markActiveSection(forcedId = null) {
  const buttons = [...document.querySelectorAll(".nav-pill[data-target]")];
  if (!buttons.length) return;
  const ids = buttons.map((button) => button.dataset.target);
  const activeId = forcedId ?? ids.reduce((best, id) => {
    const section = document.getElementById(id);
    if (!section) return best;
    const distance = Math.abs(section.getBoundingClientRect().top - 120);
    return !best || distance < best.distance ? { id, distance } : best;
  }, null)?.id;
  buttons.forEach((button) => button.classList.toggle("active", button.dataset.target === activeId));
}

async function generateSession() {
  if (!requireAuth("Entre para gerar simulados, provas e listas de questões.")) return;
  const mode = elements.modeFilter.value;
  const limit = Number(elements.countFilter.value);
  const sessionName = elements.sessionName.value.trim() || defaultSessionName();
  let questions = [];
  if (mode === "review") {
    const ids = [...new Set(getHistory().filter((entry) => !entry.correct).map((entry) => entry.questionId))];
    if (!ids.length) return showNoQuestions("Você ainda não tem erros salvos para revisar.", "Resolva algumas questões e use a revisão depois.");
    questions = (await fetchJson(`/api/questions?ids=${encodeURIComponent(ids.slice(0, limit).join(","))}`)).questions ?? [];
  } else {
    const params = new URLSearchParams({ limit: String(limit) });
    addMultiParam(params, "roles", getSelected(state.filterControls.roles)); addMultiParam(params, "exams", getSelected(state.filterControls.exams)); addMultiParam(params, "boards", getSelected(state.filterControls.boards)); addMultiParam(params, "subjects", getSelected(state.filterControls.subjects)); addMultiParam(params, "topics", getSelected(state.filterControls.topics)); addMultiParam(params, "years", getSelected(state.filterControls.years));
    questions = (await fetchJson(`/api/questions?${params.toString()}`)).questions ?? [];
  }
  if (!questions.length) return showNoQuestions("Nenhuma questão foi encontrada com os filtros atuais.", "Ajuste os filtros e tente novamente.");
  startSession({ id: crypto.randomUUID(), name: sessionName, mode, startedAt: Date.now(), elapsedBeforePause: 0, paused: false, pauseStartedAt: null, targetTimeMs: getTargetTimeMs(mode, questions.length), filters: snapshotFilters(), count: questions.length }, questions, new Map());
  enterFocusMode();
}

function startSession(session, questions, answers) {
  state.currentSession = session;
  state.sessionQuestions = questions;
  state.selectedAnswers = answers;
  state.showAnswers = false;
  state.revealedQuestionIds = new Set();
  state.activeQuestionId = questions[0]?.id ?? null;
  state.questionTimerStarts = new Map(questions.map((question) => [question.id, Date.now()]));
  elements.currentSessionName.textContent = session.name;
  elements.sessionModeLabel.textContent = modeLabel(session.mode);
  elements.sessionTargetTime.textContent = formatDuration(session.targetTimeMs);
  elements.showAnswers.textContent = "Mostrar gabarito da questão";
  elements.pauseSession.textContent = session.paused ? "Retomar" : "Pausar";
  startTimers();
  renderSession();
  persistDraft();
  if (location.hash === "#simulado") enterFocusMode({ replace: true });
}

function renderSession() {
  elements.questionList.className = "question-list";
  elements.questionList.innerHTML = "";
  state.sessionQuestions.forEach((question) => {
    const node = elements.template.content.firstElementChild.cloneNode(true);
    node.dataset.questionId = question.id;
    node.querySelector(".question-badges").textContent = `${question.organization} | ${question.board} | ${question.subject} | ${question.topic}`;
    node.querySelector(".question-title").textContent = `${question.targetRoles.join(" / ")} | ${question.examTitle} | ${question.year}`;
    node.querySelector(".question-id").textContent = question.id;
    node.querySelector(".question-statement").textContent = question.statement;
    node.querySelector(".question-timer").textContent = formatDuration(getElapsed());
    const options = node.querySelector(".question-options");
    question.options.forEach((option) => {
      const label = document.createElement("label");
      label.className = "option";
      label.innerHTML = `<input type="radio" name="${question.id}" value="${option.id}" ${state.selectedAnswers.get(question.id) === option.id ? "checked" : ""}><span><strong>${option.id}.</strong> ${option.text}</span>`;
      label.querySelector("input").addEventListener("change", (event) => { setActiveQuestion(question.id); state.selectedAnswers.set(question.id, event.target.value); if (event.target.value !== question.answer) { state.revealedQuestionIds.add(question.id); revealAnswer(node, question, event.target.value); } updateProgress(); persistDraft(); });
      options.appendChild(label);
    });
    const commentary = node.querySelector(".question-commentary");
    commentary.textContent = question.commentary;
    node.querySelector(".toggle-commentary").addEventListener("click", () => commentary.classList.toggle("hidden"));
    const source = node.querySelector(".question-source");
    if (question.sourceUrl) { source.href = question.sourceUrl; source.textContent = question.sourceLabel || "Fonte oficial"; source.classList.remove("hidden"); }
    const noteInput = node.querySelector(".question-note-input");
    noteInput.value = state.questionNotes.get(question.id) ?? "";
    noteInput.addEventListener("input", () => { state.questionNotes.set(question.id, noteInput.value); persistQuestionNotes(); persistDraft(); });
    node.addEventListener("focusin", () => setActiveQuestion(question.id));
    node.addEventListener("pointerdown", () => setActiveQuestion(question.id));
    if (state.revealedQuestionIds.has(question.id)) revealAnswer(node, question, null);
    node.classList.toggle("active-question", question.id === state.activeQuestionId);
    elements.questionList.appendChild(node);
  });
  const subjects = [...new Set(state.sessionQuestions.map((q) => q.subject))];
  elements.sessionSummary.textContent = `${state.sessionQuestions.length} questões | ${subjects.join(", ")}`;
  elements.sessionActions.classList.remove("hidden");
  elements.sessionProgress.classList.remove("hidden");
  updateVisibleTimers();
  updateProgress();
}

function renderQuestionNav() {
  if (!state.sessionQuestions.length) { elements.questionNav.classList.add("hidden"); return; }
  elements.questionNav.classList.remove("hidden");
  elements.questionNav.innerHTML = "";
  state.sessionQuestions.forEach((question, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "question-nav-button";
    button.dataset.questionId = question.id;
    button.textContent = String(index + 1);
    button.setAttribute("aria-label", `Ir para a questão ${index + 1}`);
    button.setAttribute("aria-current", String(question.id === state.activeQuestionId));
    button.addEventListener("click", () => {
      setActiveQuestion(question.id);
      document.querySelector(`[data-question-id="${question.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    elements.questionNav.appendChild(button);
  });
}
function togglePause() {
  if (!state.currentSession) return;
  if (state.currentSession.paused) {
    state.currentSession.startedAt = Date.now();
    state.currentSession.paused = false;
    state.currentSession.pauseStartedAt = null;
    elements.pauseSession.textContent = "Pausar";
    startTimers();
  } else {
    state.currentSession.elapsedBeforePause = getElapsed();
    state.currentSession.paused = true;
    state.currentSession.pauseStartedAt = Date.now();
    elements.pauseSession.textContent = "Retomar";
    stopTimers();
    updateVisibleTimers();
  }
  persistDraft();
  if (location.hash === "#simulado") enterFocusMode({ replace: true });
}

function checkSession() { if (!state.sessionQuestions.length) return; let correct = 0; const batch = []; state.sessionQuestions.forEach((question) => { const card = document.querySelector(`[data-question-id="${question.id}"]`); const selected = state.selectedAnswers.get(question.id) ?? null; const ok = selected === question.answer; if (ok) correct += 1; revealAnswer(card, question, selected); batch.push({ questionId: question.id, correct: ok, chosen: selected, at: new Date().toISOString(), sessionName: state.currentSession?.name ?? "Sessão" }); }); persistHistory(batch); refreshMetrics(); const score = percentage(correct, state.sessionQuestions.length); elements.sessionSummary.textContent = `Resultado: ${correct}/${state.sessionQuestions.length} acertos (${score}%).`; localStorage.removeItem(DRAFT_KEY); }
function revealAnswer(card, question, selectedValue) { const result = card.querySelector(".question-result"); result.classList.remove("hidden", "correct", "incorrect"); const selected = selectedValue ?? state.selectedAnswers.get(question.id) ?? null; card.querySelectorAll(".option").forEach((optionNode) => { const radio = optionNode.querySelector("input"); optionNode.classList.remove("correct", "incorrect"); if (radio.value === question.answer) optionNode.classList.add("correct"); else if (selected && radio.value === selected) optionNode.classList.add("incorrect"); }); if (!selected) { result.textContent = `Sem resposta marcada. Gabarito: ${question.answer}.`; return; } result.textContent = selected === question.answer ? "Acertou." : `Errou. Gabarito: ${question.answer}.`; result.classList.add(selected === question.answer ? "correct" : "incorrect"); }
function toggleAnswers() {
  const question = state.sessionQuestions.find((item) => item.id === state.activeQuestionId) ?? state.sessionQuestions[0];
  if (!question) return;
  const visible = state.revealedQuestionIds.has(question.id);
  visible ? state.revealedQuestionIds.delete(question.id) : state.revealedQuestionIds.add(question.id);
  renderSession();
  setActiveQuestion(question.id);
}
function setActiveQuestion(questionId) {
  state.activeQuestionId = questionId;
  document.querySelectorAll(".question-card").forEach((card) => card.classList.toggle("active-question", card.dataset.questionId === questionId));
  document.querySelectorAll(".question-nav-button").forEach((button) => {
    const active = button.dataset.questionId === questionId;
    button.classList.toggle("active", active);
    button.setAttribute("aria-current", String(active));
  });
  elements.showAnswers.textContent = state.revealedQuestionIds.has(questionId) ? "Ocultar gabarito da questão" : "Mostrar gabarito da questão";
}
function enterFocusMode({ replace = false } = {}) {
  if (!state.currentSession) return;
  document.body.classList.add("focus-mode");
  if (location.hash !== "#simulado") history[replace ? "replaceState" : "pushState"](null, "", "#simulado");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function exitFocusMode() {
  document.body.classList.remove("focus-mode");
  history.pushState(null, "", "#treino");
  document.getElementById("study-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
}
function syncFocusMode() {
  document.body.classList.toggle("focus-mode", location.hash === "#simulado" && !!state.currentSession);
}
function showNoQuestions(message, summary) { renderEmpty(message); elements.sessionSummary.textContent = summary; elements.sessionActions.classList.add("hidden"); elements.sessionProgress.classList.add("hidden"); elements.questionNav.classList.add("hidden"); }
function refreshMetrics() { const history = getHistory(); const correct = history.filter((e) => e.correct).length; const wrong = new Set(history.filter((e) => !e.correct).map((e) => e.questionId)); elements.metricTotal.textContent = state.meta?.questions ?? 0; elements.metricExams.textContent = state.meta?.exams ?? 0; elements.metricSubjects.textContent = state.meta?.subjects ?? 0; elements.metricAccuracy.textContent = history.length ? `${percentage(correct, history.length)}%` : "0%"; elements.metricReview.textContent = wrong.size; }
function renderNewsFilters() {
  if (!elements.newsFilters) return;
  const areas = [["all", "Todas"], ["nacional", "Nacional"], ["rj", "Rio de Janeiro"], ["militares", "Militares"], ["superior", "Nível superior"]];
  elements.newsFilters.innerHTML = areas.map(([key, label]) => `<button class="news-filter-chip${state.newsArea === key ? " active" : ""}" type="button" data-news-area="${key}">${label}</button>`).join("");
}
function handleNewsFilter(event) {
  const button = event.target.closest("[data-news-area]");
  if (!button) return;
  state.newsArea = button.dataset.newsArea;
  renderNewsFilters();
  renderResources(elements.newsList, getFilteredNews());
}
function getFilteredNews() { return state.newsArea === "all" ? state.news : state.news.filter((item) => Array.isArray(item.area) ? item.area.includes(state.newsArea) : item.area === state.newsArea); }

function renderResources(target, items) { if (!items.length) { target.className = `${target.id === "news-list" ? "news-list" : "library-list"} empty-copy`; target.textContent = "Nenhum item cadastrado."; return; } target.className = target.id === "news-list" ? "news-list" : "library-list"; target.innerHTML = ""; items.forEach((item) => { const node = elements.resourceTemplate.content.firstElementChild.cloneNode(true); const status = item.status ? ` | ${item.status}` : ""; node.querySelector(".resource-meta").textContent = `${item.organization} | ${item.type} | ${item.year}${status}`; node.querySelector(".resource-title").textContent = item.title; node.querySelector(".resource-description").textContent = item.description; const link = node.querySelector(".resource-link"); link.href = item.url; link.textContent = item.type === "PDF" ? "Abrir PDF" : "Abrir fonte oficial"; target.appendChild(node); }); }
function startTimers() { stopTimers(); state.timerHandle = window.setInterval(updateVisibleTimers, 1000); updateVisibleTimers(); }
function stopTimers() { if (state.timerHandle) window.clearInterval(state.timerHandle); state.timerHandle = null; }
function updateVisibleTimers() { if (!state.currentSession) return; const elapsed = getElapsed(); elements.sessionTimer.textContent = formatDuration(elapsed); document.querySelectorAll(".question-timer").forEach((node) => node.textContent = formatDuration(elapsed)); }
function getElapsed() { if (!state.currentSession) return 0; return state.currentSession.paused ? state.currentSession.elapsedBeforePause : state.currentSession.elapsedBeforePause + (Date.now() - state.currentSession.startedAt); }
function updateProgress() { if (!state.currentSession) return; const answered = state.sessionQuestions.filter((q) => state.selectedAnswers.has(q.id)).length; const total = state.sessionQuestions.length; elements.progressLabel.textContent = `${answered} de ${total} respondidas`; elements.progressDetail.textContent = answered === total ? "Sessão pronta para correção." : `Faltam ${total - answered} questões.`; elements.progressBar.style.width = `${total ? Math.round((answered / total) * 100) : 0}%`; }
function persistDraft() { if (!state.currentSession || !state.sessionQuestions.length) return; localStorage.setItem(DRAFT_KEY, JSON.stringify({ session: { ...state.currentSession, elapsedBeforePause: getElapsed(), startedAt: Date.now(), paused: state.currentSession.paused }, questionIds: state.sessionQuestions.map((q) => q.id), answers: Object.fromEntries(state.selectedAnswers) })); }
async function restoreDraft() { try { state.questionNotes = new Map(Object.entries(getQuestionNotes())); const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null"); if (!draft?.questionIds?.length) return; const payload = await fetchJson(`/api/questions?ids=${encodeURIComponent(draft.questionIds.join(","))}`); const questions = payload.questions ?? []; if (!questions.length) return; startSession(draft.session, questions, new Map(Object.entries(draft.answers ?? {}))); } catch { localStorage.removeItem(DRAFT_KEY); } }
function getQuestionNotes() { try { return JSON.parse(localStorage.getItem(NOTES_KEY) ?? "{}"); } catch { return {}; } }
function persistQuestionNotes() { localStorage.setItem(NOTES_KEY, JSON.stringify(Object.fromEntries(state.questionNotes))); }
function getHistory() { try { return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]"); } catch { return []; } }
function persistHistory(entries) { localStorage.setItem(HISTORY_KEY, JSON.stringify([...getHistory(), ...entries])); }
function getSavedSessions() { try { return JSON.parse(localStorage.getItem(SAVED_SESSIONS_KEY) ?? "[]"); } catch { return []; } }
function renderSavedSessions() { const sessions = getSavedSessions(); if (!sessions.length) { elements.savedSessions.className = "saved-list empty-copy"; elements.savedSessions.textContent = "Nenhum simulado salvo ainda."; return; } elements.savedSessions.className = "saved-list"; elements.savedSessions.innerHTML = ""; sessions.forEach((session) => { const node = elements.savedSessionTemplate.content.firstElementChild.cloneNode(true); node.querySelector(".saved-session-name").textContent = session.name; node.querySelector(".saved-session-meta").textContent = `${modeLabel(session.mode)} | ${session.count} questões`; node.querySelector(".load-session-button").addEventListener("click", () => { restoreFilters(session.filters); elements.sessionName.value = session.name; elements.modeFilter.value = session.mode; elements.countFilter.value = String(Math.min(Math.max(session.count, 5), 60)); elements.countValue.textContent = `${elements.countFilter.value} questões`; generateSession(); }); elements.savedSessions.appendChild(node); }); }
function snapshotFilters() { return { roles: getSelected(state.filterControls.roles), exams: getSelected(state.filterControls.exams), boards: getSelected(state.filterControls.boards), subjects: getSelected(state.filterControls.subjects), topics: getSelected(state.filterControls.topics), years: getSelected(state.filterControls.years) }; }
function restoreFilters(filters) { Object.entries(filters ?? {}).forEach(([key, values]) => { if (state.filterControls[key]) { state.filterControls[key].selected = new Set(values); renderSearchableSelect(state.filterControls[key]); } }); applyFilterAvailability(); }
function resetFilters() { Object.values(state.filterControls).forEach((control) => { control.selected.clear(); control.searchTerm = ""; control.input.value = ""; control.allowedValues = null; renderSearchableSelect(control); }); elements.modeFilter.value = "practice"; elements.sessionName.value = ""; elements.countFilter.value = "10"; elements.countValue.textContent = "10 questões"; state.sessionQuestions = []; state.currentSession = null; state.selectedAnswers.clear(); stopTimers(); closeAllDropdowns(); localStorage.removeItem(DRAFT_KEY); elements.currentSessionName.textContent = "Nenhuma sessão iniciada"; elements.sessionModeLabel.textContent = "-"; elements.sessionTimer.textContent = "00:00"; elements.sessionTargetTime.textContent = "-"; elements.progressBar.style.width = "0%"; elements.sessionProgress.classList.add("hidden"); elements.sessionActions.classList.add("hidden"); elements.questionNav.classList.add("hidden"); renderEmpty("Filtros limpos. Gere um novo bloco."); elements.sessionSummary.textContent = "Nenhum bloco gerado ainda."; }
function openAuth(mode, message = "") { elements.authMode.value = mode; elements.authTitle.textContent = mode === "register" ? "Criar conta" : "Entrar"; elements.authKicker.textContent = mode === "register" ? "Cadastro" : "Conta"; elements.submitAuth.textContent = mode === "register" ? "Criar conta" : "Entrar"; elements.nameField.classList.toggle("hidden", mode !== "register"); elements.authMessage.textContent = message; elements.authMessage.className = "form-message"; elements.authDialog.showModal(); }
async function submitAuth(event) { event.preventDefault(); const mode = elements.authMode.value; const body = { email: elements.authEmail.value.trim(), password: elements.authPassword.value }; if (mode === "register") body.name = elements.authName.value.trim(); try { const payload = await postJson(`/api/auth/${mode}`, body); state.user = payload.user; renderAuthState(); elements.authDialog.close(); } catch (error) { elements.authMessage.textContent = error.message; elements.authMessage.className = "form-message error"; } }
async function logout() { await postJson("/api/auth/logout", {}); state.user = null; renderAuthState(); }
function requireAuth(message) { if (state.user) return true; openAuth("login", message); return false; }
function renderAuthState() { const user = state.user; elements.userStatus.textContent = user ? `${user.name || user.email}${user.role === "admin" ? " | Admin" : ""}` : "Visitante"; elements.openLogin.classList.toggle("hidden", !!user); elements.openRegister.classList.toggle("hidden", !!user); elements.logoutButton.classList.toggle("hidden", !user); elements.adminButton.classList.toggle("hidden", user?.role !== "admin"); }
async function openAdmin() { elements.adminDialog.showModal(); elements.adminUsers.textContent = "Carregando usuários..."; try { const payload = await fetchJson("/api/admin/users"); elements.adminUsers.className = "admin-users"; elements.adminUsers.innerHTML = ""; payload.users.forEach((user) => { const row = document.createElement("article"); row.className = "resource-card"; row.innerHTML = `<h3>${escapeHtml(user.name || user.email)}</h3><p class="resource-description">${escapeHtml(user.email)} | ${escapeHtml(user.role)} | ${escapeHtml(user.created_at)}</p>`; elements.adminUsers.appendChild(row); }); } catch (error) { elements.adminUsers.textContent = error.message; } }
function renderEmpty(message) { elements.questionList.className = "question-list empty-state"; elements.questionList.textContent = message; }
function addMultiParam(params, key, values) { if (values.length) params.set(key, values.join(",")); }
function getSelected(control) { return [...control.selected]; }
function modeLabel(mode) { return { practice: "Questões", exam: "Simulado", proof: "Prova", review: "Revisão" }[mode] ?? mode; }
function defaultSessionName() { const subjects = getSelected(state.filterControls.subjects); if (subjects.length) return `${modeLabel(elements.modeFilter.value)} - ${subjects.join(" + ")}`; return `${modeLabel(elements.modeFilter.value)} ${new Date().toLocaleDateString("pt-BR")}`; }
function getTargetTimeMs(mode, count) { return Math.round(count * ({ practice: 2.5, exam: 3, proof: 3.5, review: 2 }[mode] ?? 3) * 60 * 1000); }
function formatDuration(ms) { const seconds = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(seconds / 3600); const m = Math.floor((seconds % 3600) / 60); const s = seconds % 60; return h ? `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}` : `${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`; }
function percentage(value, total) { return total ? Math.round((value / total) * 100) : 0; }
async function fetchJson(url) { const response = await fetch(url, { cache: "no-store", credentials: "same-origin" }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || `Falha ao carregar ${url}`); return data; }
async function postJson(url, body) { const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin", body: JSON.stringify(body) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || "Operação não concluída."); return data; }
function escapeHtml(value) { return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;"); }
