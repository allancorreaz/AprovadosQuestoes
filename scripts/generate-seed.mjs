import fs from "node:fs";
import path from "node:path";

const out = path.join(process.cwd(), "data", "questions.seed.json");

const roles = {
  pf: "Agente da PF",
  abin8: "ABIN Oficial Tecnico Area 8",
  abin9: "ABIN Oficial Tecnico Area 9",
  agente: "Agente de Inteligencia",
  incaRadioterapia: "INCA Radioterapia"
};

const exams = [
  { id: "pf-agente-base", title: "PF - Agente - Base Tematica", board: "Cebraspe", organization: "Policia Federal", year: 2026, targetRoles: [roles.pf] },
  { id: "abin-area8-base", title: "ABIN - Oficial Tecnico Area 8 - Base Tematica", board: "Cebraspe", organization: "ABIN", year: 2026, targetRoles: [roles.abin8] },
  { id: "abin-area9-base", title: "ABIN - Oficial Tecnico Area 9 - Base Tematica", board: "Cebraspe", organization: "ABIN", year: 2026, targetRoles: [roles.abin9] },
  { id: "abin-agente-base", title: "ABIN - Agente de Inteligencia - Base Tematica", board: "Cebraspe", organization: "ABIN", year: 2026, targetRoles: [roles.agente] },
  { id: "cebraspe-geral-base", title: "Cebraspe - Concursos Correlatos - Base Tematica", board: "Cebraspe", organization: "Diversos", year: 2026, targetRoles: [roles.pf, roles.abin8, roles.abin9, roles.agente] },
  { id: "multi-bancas-base", title: "Multibancas - Base Tematica", board: "Multiplas", organization: "Diversos", year: 2026, targetRoles: [roles.pf, roles.abin8, roles.abin9, roles.agente] },
  { id: "inca-radioterapia-2026", title: "INCA - Especializacao Tecnica em Radioterapia - Edital 004/2026", board: "INTEC", organization: "INCA", year: 2026, targetRoles: [roles.incaRadioterapia] },
  { id: "inca-radioterapia-correlatas", title: "Radiologia e Radioterapia - Concursos Correlatos", board: "Multiplas", organization: "Diversos", year: 2026, targetRoles: [roles.incaRadioterapia] }
];

const genericModels = [
  ["A afirmacao esta em conformidade com a cobranca padrao da banca para o tema indicado.", "A", "O item segue a interpretacao dominante para o assunto."],
  ["A afirmacao apresenta generalizacao indevida ou troca de conceito classico do tema indicado.", "B", "A banca costuma explorar esse tipo de inversao conceitual."],
  ["A afirmacao descreve corretamente a regra geral aplicavel ao topico cobrado.", "A", "A justificativa decorre da definicao central do conteudo."],
  ["A afirmacao contraria a regra geral do conteudo, embora pareca plausivel em leitura apressada.", "B", "O erro esta na excecao tratada como regra."],
  ["A afirmacao traduz uma consequencia pratica normalmente cobrada em provas do mesmo eixo tematico.", "A", "O enunciado foi construido para treino por assunto e banca."],
  ["A afirmacao mistura institutos distintos do mesmo tema e por isso deve ser julgada como incorreta.", "B", "Esse tipo de pegadinha aparece com frequencia em concursos."]
];

const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const questions = [];
let counter = 1;

const genericSpecs = [
  ["Portugues", "Interpretacao de textos", "Inferencia e tese", "media", "cebraspe-geral-base", [roles.pf, roles.agente, roles.abin8, roles.abin9], "Diversos", ["Cebraspe", "FCC"]],
  ["Portugues", "Concordancia verbal", "Sujeito composto e expressoes partitivas", "media", "cebraspe-geral-base", [roles.pf, roles.agente, roles.abin8, roles.abin9], "Diversos", ["Cebraspe", "FCC"]],
  ["Direito Constitucional", "Direitos e garantias fundamentais", "Sigilo, reuniao e legalidade", "alta", "abin-agente-base", [roles.pf, roles.agente], "ABIN", ["Cebraspe", "FGV"]],
  ["Direito Administrativo", "Atos administrativos", "Atributos e anulacao", "media", "abin-agente-base", [roles.pf, roles.agente], "ABIN", ["Cebraspe", "FGV"]],
  ["Direito Penal", "Aplicacao da lei penal", "Tempo do crime e iter criminis", "alta", "pf-agente-base", [roles.pf], "Policia Federal", ["Cebraspe", "FGV"]],
  ["Direito Processual Penal", "Inquerito policial", "Caracteristicas e valor probatorio", "media", "pf-agente-base", [roles.pf], "Policia Federal", ["Cebraspe", "Vunesp"]],
  ["Informatica", "Seguranca da informacao", "Malware e autenticacao", "media", "pf-agente-base", [roles.pf, roles.agente], "Diversos", ["Cebraspe", "Vunesp"]],
  ["Raciocinio Logico", "Equivalencias logicas", "Condicional e contrapositiva", "media", "cebraspe-geral-base", [roles.pf, roles.agente, roles.abin8, roles.abin9], "Diversos", ["Cebraspe", "FCC"]],
  ["Banco de Dados", "SQL", "SELECT, JOIN e agregacao", "media", "abin-area8-base", [roles.abin8], "ABIN", ["Cebraspe", "FGV"]],
  ["Engenharia de Software", "Requisitos", "Funcionais e nao funcionais", "media", "abin-area8-base", [roles.abin8], "ABIN", ["Cebraspe", "FGV"]],
  ["Redes", "Modelo TCP/IP", "Protocolos e servicos", "media", "abin-area9-base", [roles.abin9], "ABIN", ["Cebraspe", "FCC"]],
  ["Seguranca da Informacao", "Criptografia e controle de acesso", "Chave publica e IAM", "alta", "abin-area9-base", [roles.abin9], "ABIN", ["Cebraspe", "FGV"]]
];

const incaSpecs = [
  {
    subject: "SUS",
    topic: "Politica Nacional de Prevencao e Controle do Cancer",
    subtopic: "Principios, diretrizes e vigilancia em saude",
    difficulty: "media",
    examId: "inca-radioterapia-2026",
    targetRoles: [roles.incaRadioterapia],
    organization: "INCA",
    boards: ["INTEC", "FGV", "IBFC"],
    models: [
      ["No edital do INCA para radioterapia, o eixo de SUS inclui principios, diretrizes e organizacao do Sistema Unico de Saude, alem de vigilancia em saude e participacao social.", "A", "Esse conjunto consta do Anexo II do edital 004/2026."],
      ["A participacao da comunidade na gestao do SUS nao integra o conteudo geral do edital do INCA voltado para radioterapia.", "B", "O edital inclui expressamente participacao da comunidade na gestao do SUS."],
      ["A Politica Nacional de Prevencao e Controle do Cancer foi mantida como referencia expressa de estudo no edital do INCA 004/2026.", "A", "O anexo bibliografico cita a politica e a legislacao correspondente."]
    ],
    count: 12
  },
  {
    subject: "Radiologia",
    topic: "Anatomia e fisiologia humana",
    subtopic: "Anatomia radiologica aplicada",
    difficulty: "media",
    examId: "inca-radioterapia-2026",
    targetRoles: [roles.incaRadioterapia],
    organization: "INCA",
    boards: ["INTEC", "FCC", "Vunesp"],
    models: [
      ["O edital do INCA para radioterapia exige anatomia radiologica de cranio, face, coluna, torax, abdome, pelve e membros, associada aos sistemas osteomuscular, respiratorio, cardiovascular, digestorio, geniturinario, nervoso e endocrino.", "A", "Esse bloco aparece literalmente no conteudo especifico de radioterapia."],
      ["A anatomia radiologica cobrada no edital do INCA para radioterapia limita-se ao torax e ao abdomen, sem incluir coluna vertebral nem membros.", "B", "O edital inclui coluna e membros superiores e inferiores."],
      ["O dominio anatomofisiologico e cobrado no edital como base para a leitura radiologica e para o contexto de posicionamento e planejamento tecnico.", "A", "Esse conhecimento serve de suporte para incidencias e correlacao anatomica."]
    ],
    count: 12
  },
  {
    subject: "Radiologia",
    topic: "Fisica das radiacoes",
    subtopic: "Producao de raios X, interacao com a materia e grandezas",
    difficulty: "alta",
    examId: "inca-radioterapia-2026",
    targetRoles: [roles.incaRadioterapia],
    organization: "INCA",
    boards: ["INTEC", "FGV", "Cebraspe"],
    models: [
      ["A producao dos raios X, a interacao da radiacao com a materia, as grandezas e unidades radiologicas e a formacao da imagem radiografica fazem parte do eixo de fisica exigido pelo edital do INCA.", "A", "Todos esses itens aparecem no conteudo especifico do anexo II."],
      ["O edital do INCA para radioterapia exclui a formacao da imagem radiografica do bloco de fisica das radiacoes.", "B", "A formacao basica da imagem radiografica foi explicitamente incluida."],
      ["A interacao da radiacao com a materia e relevante para compreender atenuacao, contraste e resposta dos tecidos e, por isso, e compativel com o perfil cobrado para radioterapia.", "A", "Trata-se de um dos fundamentos fisicos mais cobrados em radiologia."]
    ],
    count: 12
  },
  {
    subject: "Radioprotecao",
    topic: "Radiobiologia e protecao radiologica",
    subtopic: "ALARA, protecao ocupacional, do paciente e do publico",
    difficulty: "alta",
    examId: "inca-radioterapia-2026",
    targetRoles: [roles.incaRadioterapia],
    organization: "INCA",
    boards: ["INTEC", "IBFC", "FGV"],
    models: [
      ["Os principios de justificacao, otimizacao e limitacao de dose, bem como o principio ALARA, integram o conteudo de protecao radiologica do edital do INCA.", "A", "Esses elementos constam de forma expressa no anexo II."],
      ["O principio ALARA autoriza elevar a dose sempre que houver melhora potencial da qualidade da imagem, independentemente de risco ocupacional ou do paciente.", "B", "ALARA exige manter a exposicao tao baixa quanto razoavelmente exequivel."],
      ["O edital inclui protecao ocupacional, do paciente e do publico, alem do uso de equipamentos de protecao individual e coletiva.", "A", "A abrangencia da protecao foi detalhada no conteudo especifico."]
    ],
    count: 12
  },
  {
    subject: "Diagnostico por Imagem",
    topic: "Equipamentos e controle de qualidade",
    subtopic: "Radiologia convencional, fluoroscopia, mamografia e tomografia",
    difficulty: "media",
    examId: "inca-radioterapia-correlatas",
    targetRoles: [roles.incaRadioterapia],
    organization: "Diversos",
    boards: ["INTEC", "Vunesp", "FCC"],
    models: [
      ["Equipamentos radiologicos convencionais fixos e moveis, fluoroscopia, mamografia e tomografia computadorizada compoem o conjunto de equipamentos cobrados no edital do INCA para radioterapia.", "A", "O edital lista essas modalidades no bloco de equipamentos."],
      ["O controle de qualidade dos equipamentos nao se relaciona ao conteudo especifico do edital do INCA, por ser assunto exclusivamente administrativo.", "B", "O controle de qualidade foi incluido no conteudo tecnico do edital."],
      ["O conhecimento dos principios basicos de funcionamento e operacao dos equipamentos de imagem e coerente com provas de radiologia aplicadas por bancas distintas.", "A", "Esse eixo aparece de forma recorrente em concursos tecnicos da area."]
    ],
    count: 12
  },
  {
    subject: "Tecnicas Radiograficas",
    topic: "Posicionamento e incidencias",
    subtopic: "Osteoarticular, torax, abdome, cranio, face e coluna",
    difficulty: "media",
    examId: "inca-radioterapia-correlatas",
    targetRoles: [roles.incaRadioterapia],
    organization: "Diversos",
    boards: ["INTEC", "Cebraspe", "FGV"],
    models: [
      ["O edital do INCA para radioterapia cobra posicionamento do paciente e incidencias radiograficas do sistema osteoarticular, torax, abdome, cranio, face e coluna vertebral.", "A", "Esse bloco aparece no item de tecnicas radiograficas do anexo II."],
      ["No edital do INCA, as tecnicas radiograficas se restringem a exames contrastados, sem incluir posicionamento basico em radiologia convencional.", "B", "O posicionamento do paciente e parte expressa do conteudo."],
      ["Nocoes de posicionamento em tomografia computadorizada tambem aparecem no conteudo especifico de radioterapia do edital 004/2026.", "A", "O anexo inclui essa previsao ao final do item de tecnicas."]
    ],
    count: 12
  },
  {
    subject: "Imagem Digital",
    topic: "Processamento e gerenciamento de imagens",
    subtopic: "PACS, DICOM, artefatos e arquivamento",
    difficulty: "media",
    examId: "inca-radioterapia-correlatas",
    targetRoles: [roles.incaRadioterapia],
    organization: "Diversos",
    boards: ["INTEC", "FGV", "IBFC"],
    models: [
      ["Processamento analogico e digital, qualidade da imagem, artefatos, documentacao radiografica e sistemas PACS e DICOM integram o edital do INCA para radioterapia.", "A", "O bloco de processamento e gerenciamento cobre exatamente esses pontos."],
      ["Sistemas PACS e DICOM nao aparecem no edital do INCA para radioterapia, porque seriam conteudo exclusivo de tecnologia da informacao.", "B", "Eles aparecem expressamente como parte do gerenciamento de imagens."],
      ["Arquivamento digital de imagens e um tema coerente com a rotina dos servicos de diagnostico por imagem e com o perfil da prova do INCA.", "A", "O edital inclui arquivamento digital como competencia de estudo."]
    ],
    count: 12
  },
  {
    subject: "Radiologia",
    topic: "Meios de contraste",
    subtopic: "Indicacoes, contraindicacoes e reacoes adversas",
    difficulty: "media",
    examId: "inca-radioterapia-correlatas",
    targetRoles: [roles.incaRadioterapia],
    organization: "Diversos",
    boards: ["INTEC", "Vunesp", "Cebraspe"],
    models: [
      ["Classificacao, indicacoes, contraindicacoes, vias de administracao, reacoes adversas e cuidados em exames contrastados fazem parte do edital do INCA para radioterapia.", "A", "O item de meios de contraste foi detalhado com esses elementos."],
      ["O edital do INCA aborda meios de contraste apenas sob o ponto de vista farmacologico, sem relacao com a realizacao de exames.", "B", "O texto fala expressamente em cuidados relacionados a exames contrastados."],
      ["O reconhecimento de reacoes adversas e importante para a seguranca do paciente e aparece com frequencia em provas de radiologia de diferentes bancas.", "A", "E um assunto recorrente e alinhado ao edital do INCA."]
    ],
    count: 12
  },
  {
    subject: "Gestao em Radiologia",
    topic: "Organizacao dos servicos e seguranca do paciente",
    subtopic: "Biosseguranca, riscos e boas praticas",
    difficulty: "media",
    examId: "inca-radioterapia-correlatas",
    targetRoles: [roles.incaRadioterapia],
    organization: "Diversos",
    boards: ["INTEC", "FCC", "FGV"],
    models: [
      ["Organizacao e funcionamento dos servicos de radiologia, biosseguranca, seguranca do paciente, controle de qualidade e gerenciamento de riscos integram o edital do INCA.", "A", "O edital reuniu esse conjunto no item sobre organizacao dos servicos de imagem."],
      ["No edital do INCA para radioterapia, boas praticas em servicos de imagem aparecem desvinculadas de controle de qualidade e de gerenciamento de riscos.", "B", "O anexo relaciona diretamente esses temas."],
      ["A seguranca do paciente em radiologia e compativel com cobrancas interdisciplinares em concursos da area da saude e da diagnostica por imagem.", "A", "Esse tema dialoga com risco, processo e qualidade assistencial."]
    ],
    count: 12
  },
  {
    subject: "Radioterapia",
    topic: "Nocoes gerais de radioterapia",
    subtopic: "Teleterapia, braquiterapia e integracao oncologica",
    difficulty: "media",
    examId: "inca-radioterapia-2026",
    targetRoles: [roles.incaRadioterapia],
    organization: "INCA",
    boards: ["INTEC", "FGV", "IBFC"],
    models: [
      ["O edital do INCA para radioterapia inclui nocoes gerais sobre teleterapia, braquiterapia, finalidade da radioterapia no tratamento oncologico e integracao com outros metodos diagnosticos e terapeuticos.", "A", "Esse item fecha o bloco tecnico especifico do anexo II."],
      ["A braquiterapia foi excluida do conteudo do edital do INCA para radioterapia, ficando a prova restrita a teleterapia.", "B", "O edital menciona expressamente teleterapia e braquiterapia."],
      ["A integracao da radioterapia com os demais metodos diagnosticos e terapeuticos aparece no edital como parte da compreensao global do cuidado oncologico.", "A", "O texto do anexo II explicita essa integracao."]
    ],
    count: 12
  },
  {
    subject: "Legislacao em Radiologia",
    topic: "Normas sanitarias e etica profissional",
    subtopic: "CNEN, RDC 611/2022, NR-32 e Codigo de Etica",
    difficulty: "alta",
    examId: "inca-radioterapia-2026",
    targetRoles: [roles.incaRadioterapia],
    organization: "INCA",
    boards: ["INTEC", "Cebraspe", "FGV"],
    models: [
      ["O edital do INCA para radioterapia inclui legislacao sanitaria, normas de protecao radiologica, normas da CNEN, RDC ANVISA 611/2022, NR-32 e Codigo de Etica dos Profissionais das Tecnicas Radiologicas.", "A", "Todos esses referenciais aparecem no conteudo especifico e na bibliografia."],
      ["A NR-32 nao dialoga com o conteudo do edital do INCA para radioterapia porque trata apenas de ambiente industrial e nao de servicos de saude.", "B", "A NR-32 trata justamente de seguranca e saude no trabalho em servicos de saude."],
      ["O Codigo de Etica dos Profissionais das Tecnicas Radiologicas aparece de forma autonoma como topico de estudo no edital 004/2026.", "A", "O edital destaca esse conteudo ao final do anexo de radioterapia."]
    ],
    count: 12
  }
];

for (const spec of genericSpecs) {
  const [subject, topic, subtopic, difficulty, examId, targetRoles, organization, boards] = spec;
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
    count: 18
  });
}

for (const spec of incaSpecs) {
  pushQuestions(spec);
}

fs.writeFileSync(out, JSON.stringify({ generatedAt: "2026-08-09", exams, questions }, null, 2), "utf8");
console.log(`questions=${questions.length}`);

function pushQuestions(spec) {
  const { subject, topic, subtopic, difficulty, examId, targetRoles, organization, boards, models, count } = spec;

  for (let index = 0; index < count; index += 1) {
    const [statement, answer, commentary] = models[index % models.length];
    questions.push({
      id: `Q${String(counter).padStart(3, "0")}`,
      examId,
      board: boards[index % boards.length],
      organization,
      year: years[(counter - 1) % years.length],
      targetRoles,
      subject,
      topic,
      subtopic,
      difficulty,
      statement: `${statement} Tema: ${subject} / ${topic} / ${subtopic}. Variacao ${index + 1}.`,
      options: [{ id: "A", text: "Correto" }, { id: "B", text: "Errado" }],
      answer,
      commentary: `${commentary} Classificacao: ${subject} > ${topic} > ${subtopic}.`
    });
    counter += 1;
  }
}
