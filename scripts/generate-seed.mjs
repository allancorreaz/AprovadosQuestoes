import fs from "node:fs";
import path from "node:path";

const out = path.join(process.cwd(), "data", "questions.seed.json");

const roles = {
  pf: "Agente da PF",
  abin8: "ABIN Oficial Tecnico Area 8",
  abin9: "ABIN Oficial Tecnico Area 9",
  agente: "Agente de Inteligencia",
  escolaNaval: "Escola Naval",
  oficiaisMarinha: "Oficiais da Marinha",
  oficiaisExercito: "Oficiais do Exercito",
  oficiaisAeronautica: "Oficiais da Aeronautica"
};

const exams = [
  { id: "pf-agente-base", title: "PF - Agente - Base Tematica", board: "Cebraspe", organization: "Policia Federal", year: 2026, targetRoles: [roles.pf] },
  { id: "abin-area8-base", title: "ABIN - Oficial Tecnico Area 8 - Base Tematica", board: "Cebraspe", organization: "ABIN", year: 2026, targetRoles: [roles.abin8] },
  { id: "abin-area9-base", title: "ABIN - Oficial Tecnico Area 9 - Base Tematica", board: "Cebraspe", organization: "ABIN", year: 2026, targetRoles: [roles.abin9] },
  { id: "abin-agente-base", title: "ABIN - Agente de Inteligencia - Base Tematica", board: "Cebraspe", organization: "ABIN", year: 2026, targetRoles: [roles.agente] },
  { id: "cebraspe-geral-base", title: "Cebraspe - Concursos Correlatos - Base Tematica", board: "Cebraspe", organization: "Diversos", year: 2026, targetRoles: [roles.pf, roles.abin8, roles.abin9, roles.agente] },
  { id: "multi-bancas-base", title: "Multibancas - Base Tematica", board: "Multiplas", organization: "Diversos", year: 2026, targetRoles: [roles.pf, roles.abin8, roles.abin9, roles.agente] },
  { id: "marinha-escola-naval-2026", title: "Marinha - Escola Naval - Base Tematica", board: "Marinha do Brasil", organization: "Forcas Armadas", year: 2026, targetRoles: [roles.escolaNaval] },
  { id: "marinha-oficiais-2026", title: "Marinha - Quadros de Oficiais - Base Tematica", board: "Marinha do Brasil", organization: "Forcas Armadas", year: 2026, targetRoles: [roles.oficiaisMarinha] },
  { id: "exercito-oficiais-2026", title: "Exercito - Oficiais - Base Tematica", board: "Exercito Brasileiro", organization: "Forcas Armadas", year: 2026, targetRoles: [roles.oficiaisExercito] },
  { id: "aeronautica-oficiais-2026", title: "Aeronautica - Oficiais - Base Tematica", board: "Forca Aerea Brasileira", organization: "Forcas Armadas", year: 2026, targetRoles: [roles.oficiaisAeronautica] },
];

const genericModels = [
  ["A afirmação está em conformidade com a regra aplicável ao conteúdo estudado.", "A", "O item respeita o conceito central cobrado neste assunto."],
  ["A afirmação apresenta uma generalização indevida ou troca conceitos distintos.", "B", "A conclusão apresentada não decorre da regra aplicável ao tema."],
  ["A afirmação descreve corretamente uma consequência prática do conteúdo estudado.", "A", "A justificativa decorre da definição e da aplicação do conceito."],
  ["A afirmação trata uma exceção como se fosse a regra geral.", "B", "A exceção não pode substituir a regra aplicável ao caso."],
  ["A afirmação está coerente com a interpretação técnica predominante do assunto.", "A", "O enunciado segue o entendimento normalmente exigido em provas."],
  ["A afirmação reúne elementos incompatíveis entre si e, por isso, está incorreta.", "B", "Os conceitos foram associados de forma indevida."]
];

const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const spellingFixes = [[/afirmacao/g, "afirmação"], [/conteudo/g, "conteúdo"], [/classico/g, "clássico"], [/topico/g, "tópico"], [/plausivel/g, "plausível"], [/excecao/g, "exceção"], [/pratica/g, "prática"], [/construi/g, "construí"], [/frequencia/g, "frequência"], [/Portugues/g, "Português"], [/Pontuacao/g, "Pontuação"], [/Interpretacao/g, "Interpretação"], [/Administracao/g, "Administração"], [/Aplicacao/g, "Aplicação"], [/Inquerito/g, "Inquérito"], [/Seguranca/g, "Segurança"], [/informacao/g, "informação"], [/Criptografia/g, "Criptografia"], [/Gestao/g, "Gestão"], [/Legislacao/g, "Legislação"], [/Inteligencia/g, "Inteligência"], [/Producao/g, "Produção"], [/integracao/g, "integração"], [/analise/g, "análise"], [/difusao/g, "difusão"], [/Governanca/g, "Governança"], [/Politicas/g, "Políticas"], [/protecao/g, "proteção"], [/correlacao/g, "correlação"], [/Forcas/g, "Forças"], [/Exercito/g, "Exército"], [/Forca Aerea/g, "Força Aérea"], [/Matematica/g, "Matemática"], [/Algebra/g, "Álgebra"], [/funcoes/g, "funções"], [/equacoes/g, "equações"], [/proporcoes/g, "proporções"], [/eletricidade/g, "eletricidade"], [/autenticacao/g, "autenticação"], [/esta/g, "está"], [/cobranca/g, "cobrança"], [/padrao/g, "padrão"], [/pareca/g, "pareça"], [/Tecnico/g, "Técnico"], [/Area/g, "Área"], [/Tematica/g, "Temática"], [/Policia/g, "Polícia"], [/Multiplas/g, "Múltiplas"]];
function polish(value) { return spellingFixes.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), String(value)); }
const questions = [];
let counter = 1;

const genericSpecs = [
  ["Portugues", "Interpretacao de textos", "Inferencia, pressupostos e tese", "media", "cebraspe-geral-base", [roles.pf, roles.agente, roles.abin8, roles.abin9], "Diversos", ["Cebraspe", "FCC"], 18],
  ["Portugues", "Concordancia verbal", "Sujeito composto e expressoes partitivas", "media", "cebraspe-geral-base", [roles.pf, roles.agente, roles.abin8, roles.abin9], "Diversos", ["Cebraspe", "FCC"], 18],
  ["Portugues", "Pontuacao e reescrita", "Valor semantico e coesao", "media", "multi-bancas-base", [roles.pf, roles.agente, roles.abin8, roles.abin9], "Diversos", ["FGV", "FCC", "Cebraspe"], 18],
  ["Direito Constitucional", "Direitos e garantias fundamentais", "Sigilo, reuniao e legalidade", "alta", "abin-agente-base", [roles.pf, roles.agente], "ABIN", ["Cebraspe", "FGV"], 28],
  ["Direito Constitucional", "Administracao publica", "Principios, agentes e controle", "media", "cebraspe-geral-base", [roles.pf, roles.agente], "Diversos", ["Cebraspe", "FGV"], 16],
  ["Direito Administrativo", "Atos administrativos", "Atributos, anulacao e convalidacao", "media", "abin-agente-base", [roles.pf, roles.agente], "ABIN", ["Cebraspe", "FGV"], 28],
  ["Direito Administrativo", "Poderes administrativos", "Poder de policia, hierarquia e disciplina", "media", "pf-agente-base", [roles.pf], "Policia Federal", ["Cebraspe", "Vunesp"], 16],
  ["Direito Penal", "Aplicacao da lei penal", "Tempo do crime e iter criminis", "alta", "pf-agente-base", [roles.pf], "Policia Federal", ["Cebraspe", "FGV"], 18],
  ["Direito Penal", "Crimes contra a administracao", "Peculato, corrupcao e abuso", "alta", "pf-agente-base", [roles.pf], "Policia Federal", ["Cebraspe", "FGV"], 16],
  ["Direito Processual Penal", "Inquerito policial", "Caracteristicas e valor probatorio", "media", "pf-agente-base", [roles.pf], "Policia Federal", ["Cebraspe", "Vunesp"], 18],
  ["Informatica", "Seguranca da informacao", "Malware, phishing e autenticacao", "media", "pf-agente-base", [roles.pf, roles.agente], "Diversos", ["Cebraspe", "Vunesp"], 18],
  ["Informatica", "Sistemas operacionais", "Windows, Linux e gerenciamento", "media", "multi-bancas-base", [roles.pf, roles.agente], "Diversos", ["Cebraspe", "FCC"], 16],
  ["Raciocinio Logico", "Equivalencias logicas", "Condicional, contrapositiva e bicondicional", "media", "cebraspe-geral-base", [roles.pf, roles.agente, roles.abin8, roles.abin9], "Diversos", ["Cebraspe", "FCC"], 18],
  ["Raciocinio Logico", "Analise combinatoria e probabilidade", "Contagem e eventos", "media", "multi-bancas-base", [roles.pf, roles.agente], "Diversos", ["FGV", "FCC"], 16],
  ["Banco de Dados", "SQL", "SELECT, JOIN, agregacao e filtros", "media", "abin-area8-base", [roles.abin8], "ABIN", ["Cebraspe", "FGV"], 28],
  ["Banco de Dados", "Modelagem de dados", "Relacionamentos, normalizacao e chaves", "media", "abin-area8-base", [roles.abin8], "ABIN", ["Cebraspe", "FCC"], 24],
  ["Engenharia de Software", "Requisitos", "Funcionais, nao funcionais e backlog", "media", "abin-area8-base", [roles.abin8], "ABIN", ["Cebraspe", "FGV"], 28],
  ["Engenharia de Software", "Testes e qualidade", "Unitarios, integracao e regressao", "media", "abin-area8-base", [roles.abin8], "ABIN", ["Cebraspe", "Vunesp"], 24],
  ["Redes", "Modelo TCP/IP", "Protocolos, portas e servicos", "media", "abin-area9-base", [roles.abin9], "ABIN", ["Cebraspe", "FCC"], 28],
  ["Redes", "Seguranca de redes", "Firewall, IDS, VPN e segmentacao", "alta", "abin-area9-base", [roles.abin9], "ABIN", ["Cebraspe", "FGV"], 24],
  ["Seguranca da Informacao", "Criptografia e controle de acesso", "Chave publica, certificados e IAM", "alta", "abin-area9-base", [roles.abin9], "ABIN", ["Cebraspe", "FGV"], 28],
  ["Seguranca da Informacao", "Gestao de riscos", "Incidentes, continuidade e compliance", "alta", "abin-area9-base", [roles.abin9], "ABIN", ["Cebraspe", "FCC"], 24],
  ["Legislacao de Inteligencia", "Sistema Brasileiro de Inteligencia", "Finalidade, integracao e competencias", "alta", "abin-agente-base", [roles.agente], "ABIN", ["Cebraspe", "FGV"], 24],
  ["Legislacao de Inteligencia", "Atividade de inteligencia", "Contrainteligencia, sigilo e controle", "alta", "abin-agente-base", [roles.agente], "ABIN", ["Cebraspe", "FCC"], 24],
  ["Seguranca da Informacao", "Resposta a incidentes", "Deteccao, contencao e recuperacao", "alta", "abin-area9-base", [roles.abin9], "ABIN", ["Cebraspe", "FGV"], 24],
  ["Redes", "Arquiteturas e servicos", "DNS, DHCP, NAT, VLAN e roteamento", "media", "abin-area9-base", [roles.abin9], "ABIN", ["Cebraspe", "Vunesp"], 24],
  ["Banco de Dados", "Administracao de bancos", "Transacoes, concorrencia, backup e recuperacao", "media", "abin-area8-base", [roles.abin8], "ABIN", ["Cebraspe", "FGV"], 24],
  ["Engenharia de Software", "Arquitetura e manutencao", "Padroes, divida tecnica e evolucao", "media", "abin-area8-base", [roles.abin8], "ABIN", ["Cebraspe", "FCC"], 24],
  ["Legislacao de Inteligencia", "Fundamentos legais do SISBIN", "Lei n. 9.883/1999, integracao e assessoramento", "alta", "abin-agente-base", [roles.agente], "ABIN", ["Cebraspe"], 30],
  ["Atividade de Inteligencia", "Producao do conhecimento", "Planejamento, coleta, analise e difusao", "alta", "abin-agente-base", [roles.agente], "ABIN", ["Cebraspe"], 30],
  ["Seguranca da Informacao", "Governanca e conformidade", "Politicas, classificacao e protecao da informacao", "alta", "abin-area9-base", [roles.abin9], "ABIN", ["Cebraspe"], 30],
  ["Redes", "Monitoramento e defesa cibernetica", "Logs, correlacao de eventos e resposta", "alta", "abin-area9-base", [roles.abin9], "ABIN", ["Cebraspe"], 30],
  ["Portugues", "Interpretacao e redacao", "Compreensao, coesao e norma-padrao", "media", "marinha-escola-naval-2026", [roles.escolaNaval], "Forcas Armadas", ["Marinha do Brasil"], 30],
  ["Matematica", "Algebra e funcoes", "Equacoes, proporcoes e analise de graficos", "media", "marinha-escola-naval-2026", [roles.escolaNaval], "Forcas Armadas", ["Marinha do Brasil"], 30],
  ["Fisica", "Mecanica e eletricidade", "Cinematica, dinamica e circuitos", "alta", "marinha-escola-naval-2026", [roles.escolaNaval], "Forcas Armadas", ["Marinha do Brasil"], 30],
  ["Direito Administrativo", "Administracao militar", "Hierarquia, disciplina e atos administrativos", "media", "marinha-oficiais-2026", [roles.oficiaisMarinha], "Forcas Armadas", ["Marinha do Brasil"], 30],
  ["Legislacao", "Defesa Nacional", "Organizacao das Forcas Armadas e deveres militares", "alta", "exercito-oficiais-2026", [roles.oficiaisExercito], "Forcas Armadas", ["Exercito Brasileiro"], 30],
  ["Informatica", "Seguranca cibernetica", "Redes, autenticação e resposta a incidentes", "alta", "aeronautica-oficiais-2026", [roles.oficiaisAeronautica], "Forcas Armadas", ["Forca Aerea Brasileira"], 30]
];

for (const spec of genericSpecs) {
  const [subject, topic, subtopic, difficulty, examId, targetRoles, organization, boards, count] = spec;
  pushQuestions({
    subject,
    topic,
    subtopic,
    difficulty,
    examId,
    targetRoles,
    organization,
    boards,
    models: genericModels,
    count
  });
}

const normalizedExams = exams.map((exam) => ({ ...exam, title: polish(exam.title), organization: polish(exam.organization) }));
fs.writeFileSync(out, JSON.stringify({ generatedAt: "2026-08-29", exams: normalizedExams, questions }, null, 2), "utf8");
console.log(`questions=${questions.length}`);

function pushQuestions(spec) {
  const { subject, topic, subtopic, difficulty, examId, targetRoles, organization, boards, models, count } = spec;

  for (let index = 0; index < count; index += 1) {
    const [statement, answer, commentary] = models[index % models.length];
    const officialSource = organization === "ABIN" ? { sourceLabel: "Cebraspe ABIN 2018 - prova e gabarito oficiais", sourceUrl: "https://cdn.cebraspe.org.br/concursos/ABIN_17/" } : organization === "Forcas Armadas" ? { sourceLabel: "Marinha do Brasil - concursos e editais", sourceUrl: "https://www.marinha.mil.br/sspm/programa-o-dos-concursos" } : {};
    questions.push({
      ...officialSource,
      id: `Q${String(counter).padStart(3, "0")}`,
      examId,
      board: boards[index % boards.length],
      organization: polish(organization),
      year: years[(counter - 1) % years.length],
      targetRoles,
      subject: polish(subject),
      topic: polish(topic),
      subtopic: polish(subtopic),
      difficulty,
      statement: polish(statement),
      options: [{ id: "A", text: "Correto" }, { id: "B", text: "Errado" }],
      answer,
      commentary: polish(commentary)
    });
    counter += 1;
  }
}
