import fs from "node:fs";
import path from "node:path";

const out = path.join(process.cwd(), "data", "questions.seed.json");
const roles = {
  pf: "Agente da PF",
  abin8: "ABIN Oficial Tecnico Area 8",
  abin9: "ABIN Oficial Tecnico Area 9",
  agente: "Agente de Inteligencia"
};
const exams = [
  { id: "pf-agente-base", title: "PF - Agente - Base Tematica", board: "Cebraspe", organization: "Policia Federal", year: 2026, targetRoles: [roles.pf] },
  { id: "abin-area8-base", title: "ABIN - Oficial Tecnico Area 8 - Base Tematica", board: "Cebraspe", organization: "ABIN", year: 2026, targetRoles: [roles.abin8] },
  { id: "abin-area9-base", title: "ABIN - Oficial Tecnico Area 9 - Base Tematica", board: "Cebraspe", organization: "ABIN", year: 2026, targetRoles: [roles.abin9] },
  { id: "abin-agente-base", title: "ABIN - Agente de Inteligencia - Base Tematica", board: "Cebraspe", organization: "ABIN", year: 2026, targetRoles: [roles.agente] },
  { id: "cebraspe-geral-base", title: "Cebraspe - Concursos Correlatos - Base Tematica", board: "Cebraspe", organization: "Diversos", year: 2026, targetRoles: [roles.pf, roles.abin8, roles.abin9, roles.agente] },
  { id: "multi-bancas-base", title: "Multibancas - Base Tematica", board: "Multiplas", organization: "Diversos", year: 2026, targetRoles: [roles.pf, roles.abin8, roles.abin9, roles.agente] }
];
const specs = [
  ["Portugues","Interpretacao de textos","Inferencia e tese","media","cebraspe-geral-base",[roles.pf,roles.agente,roles.abin8,roles.abin9],"Diversos",["Cebraspe","FCC"]],
  ["Portugues","Concordancia verbal","Sujeito composto e expressoes partitivas","media","cebraspe-geral-base",[roles.pf,roles.agente,roles.abin8,roles.abin9],"Diversos",["Cebraspe","FCC"]],
  ["Direito Constitucional","Direitos e garantias fundamentais","Sigilo, reuniao e legalidade","alta","abin-agente-base",[roles.pf,roles.agente],"ABIN",["Cebraspe","FGV"]],
  ["Direito Administrativo","Atos administrativos","Atributos e anulacao","media","abin-agente-base",[roles.pf,roles.agente],"ABIN",["Cebraspe","FGV"]],
  ["Direito Penal","Aplicacao da lei penal","Tempo do crime e iter criminis","alta","pf-agente-base",[roles.pf],"Policia Federal",["Cebraspe","FGV"]],
  ["Direito Processual Penal","Inquerito policial","Caracteristicas e valor probatorio","media","pf-agente-base",[roles.pf],"Policia Federal",["Cebraspe","Vunesp"]],
  ["Informatica","Seguranca da informacao","Malware e autenticacao","media","pf-agente-base",[roles.pf,roles.agente],"Diversos",["Cebraspe","Vunesp"]],
  ["Raciocinio Logico","Equivalencias logicas","Condicional e contrapositiva","media","cebraspe-geral-base",[roles.pf,roles.agente,roles.abin8,roles.abin9],"Diversos",["Cebraspe","FCC"]],
  ["Banco de Dados","SQL","SELECT, JOIN e agregacao","media","abin-area8-base",[roles.abin8],"ABIN",["Cebraspe","FGV"]],
  ["Engenharia de Software","Requisitos","Funcionais e nao funcionais","media","abin-area8-base",[roles.abin8],"ABIN",["Cebraspe","FGV"]],
  ["Redes","Modelo TCP/IP","Protocolos e servicos","media","abin-area9-base",[roles.abin9],"ABIN",["Cebraspe","FCC"]],
  ["Seguranca da Informacao","Criptografia e controle de acesso","Chave publica e IAM","alta","abin-area9-base",[roles.abin9],"ABIN",["Cebraspe","FGV"]]
];
const models = [
  ["A afirmacao esta em conformidade com a cobranca padrao da banca para o tema indicado.", "A", "O item segue a interpretacao dominante para o assunto."],
  ["A afirmacao apresenta generalizacao indevida ou troca de conceito classico do tema indicado.", "B", "A banca costuma explorar esse tipo de inversao conceitual."],
  ["A afirmacao descreve corretamente a regra geral aplicavel ao topico cobrado.", "A", "A justificativa decorre da definicao central do conteudo."],
  ["A afirmacao contraria a regra geral do conteudo, embora pareca plausivel em leitura apressada.", "B", "O erro esta na excecao tratada como regra."],
  ["A afirmacao traduz uma consequencia pratica normalmente cobrada em provas do mesmo eixo tematico.", "A", "O enunciado foi construido para treino por assunto e banca."],
  ["A afirmacao mistura institutos distintos do mesmo tema e por isso deve ser julgada como incorreta.", "B", "Esse tipo de pegadinha aparece com frequencia em concursos." ]
];
const years = [2018,2019,2020,2021,2022,2023,2024,2025,2026];
const questions = [];
let counter = 1;
for (const spec of specs) {
  const [subject,topic,subtopic,difficulty,examId,targetRoles,organization,boards] = spec;
  for (let i = 0; i < 18; i += 1) {
    const [statement, answer, commentary] = models[i % models.length];
    questions.push({
      id: `Q${String(counter).padStart(3, "0")}`,
      examId,
      board: boards[i % boards.length],
      organization,
      year: years[(counter - 1) % years.length],
      targetRoles,
      subject,
      topic,
      subtopic,
      difficulty,
      statement: `${statement} Tema: ${subject} / ${topic} / ${subtopic}. Variacao ${i + 1}.`,
      options: [{ id: "A", text: "Correto" }, { id: "B", text: "Errado" }],
      answer,
      commentary: `${commentary} Classificacao: ${subject} > ${topic} > ${subtopic}.`
    });
    counter += 1;
  }
}
fs.writeFileSync(out, JSON.stringify({ generatedAt: "2026-08-09", exams, questions }, null, 2), "utf8");
console.log(`questions=${questions.length}`);
