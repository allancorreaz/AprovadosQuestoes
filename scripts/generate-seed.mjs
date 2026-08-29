import fs from "node:fs";
import path from "node:path";

const out = path.join(process.cwd(), "data", "questions.seed.json");
const roles = {
  pf: "Agente da Polícia Federal",
  abin: "Oficial de Inteligência da ABIN",
  naval: "Escola Naval",
  marinha: "Oficiais da Marinha",
  exercito: "Oficiais do Exército",
  fab: "Oficiais da Aeronáutica"
};

const sources = {
  constitution: { label: "Constituição Federal - Planalto", url: "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm" },
  administrative: { label: "Lei nº 9.784/1999 - Planalto", url: "https://www.planalto.gov.br/ccivil_03/leis/l9784.htm" },
  penal: { label: "Código Penal - Planalto", url: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm" },
  procedure: { label: "Código de Processo Penal - Planalto", url: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del3689.htm" },
  intelligence: { label: "Lei nº 9.883/1999 - Planalto", url: "https://www.planalto.gov.br/ccivil_03/leis/l9883.htm" },
  military: { label: "Estatuto dos Militares - Planalto", url: "https://www.planalto.gov.br/ccivil_03/leis/l6880.htm" },
  navy: { label: "Marinha do Brasil - programação de concursos", url: "https://www.marinha.mil.br/sspm/programa-o-dos-concursos" },
  abin: { label: "Cebraspe ABIN 2018 - provas e gabaritos", url: "https://cdn.cebraspe.org.br/concursos/ABIN_17/" }
};

const exams = [
  { id: "pf-superior", title: "Polícia Federal - Base de nível superior", board: "Cebraspe", organization: "Polícia Federal", year: 2026, targetRoles: [roles.pf] },
  { id: "abin-superior", title: "ABIN - Base de nível superior", board: "Cebraspe", organization: "ABIN", year: 2026, targetRoles: [roles.abin] },
  { id: "marinha-escola-naval", title: "Marinha - Escola Naval", board: "Marinha do Brasil", organization: "Forças Armadas", year: 2026, targetRoles: [roles.naval] },
  { id: "marinha-oficiais", title: "Marinha - Quadros de Oficiais", board: "Marinha do Brasil", organization: "Forças Armadas", year: 2026, targetRoles: [roles.marinha] },
  { id: "exercito-oficiais", title: "Exército - Oficiais", board: "Exército Brasileiro", organization: "Forças Armadas", year: 2026, targetRoles: [roles.exercito] },
  { id: "fab-oficiais", title: "Aeronáutica - Oficiais", board: "Força Aérea Brasileira", organization: "Forças Armadas", year: 2026, targetRoles: [roles.fab] }
];

const specs = [
  ["Direito Constitucional", "Direitos e garantias fundamentais", "Aplicação imediata e proteção de direitos", "alta", "pf-superior", [roles.pf], "Polícia Federal", sources.constitution, [
    ["As normas definidoras dos direitos e garantias fundamentais têm aplicação imediata, conforme a Constituição Federal.", "A", "A Constituição prevê a aplicação imediata dessas normas no art. 5º, § 1º."],
    ["O direito de reunião em locais abertos ao público depende de autorização prévia da autoridade competente.", "B", "A Constituição exige prévio aviso à autoridade competente, e não autorização."],
    ["É assegurado a todos o acesso à informação, resguardado o sigilo da fonte quando necessário ao exercício profissional.", "A", "A regra consta do art. 5º, XIV, da Constituição Federal."]
  ]],
  ["Direito Constitucional", "Administração pública", "Princípios constitucionais e concurso público", "alta", "pf-superior", [roles.pf], "Polícia Federal", sources.constitution, [
    ["A administração pública direta e indireta deve obedecer aos princípios de legalidade, impessoalidade, moralidade, publicidade e eficiência.", "A", "São os princípios expressos no caput do art. 37 da Constituição."],
    ["A investidura em cargo ou emprego público dispensa aprovação prévia em concurso quando o candidato possui experiência profissional comprovada.", "B", "A regra constitucional exige aprovação prévia em concurso, ressalvadas as nomeações para cargo em comissão."],
    ["O prazo de validade do concurso público será de até dois anos, prorrogável uma vez por igual período.", "A", "A previsão está no art. 37, III, da Constituição."]
  ]],
  ["Direito Administrativo", "Atos administrativos", "Anulação, revogação e convalidação", "alta", "abin-superior", [roles.abin], "ABIN", sources.administrative, [
    ["A administração deve anular seus próprios atos quando eivados de vício de legalidade.", "A", "A Lei nº 9.784/1999 determina a anulação de atos ilegais."],
    ["A revogação de ato administrativo decorre de ilegalidade e produz efeitos retroativos obrigatoriamente.", "B", "A revogação decorre de conveniência e oportunidade; ilegalidade leva à anulação."],
    ["Atos com defeitos sanáveis podem ser convalidados pela própria administração, desde que não haja lesão ao interesse público nem prejuízo a terceiros.", "A", "A convalidação está disciplinada no art. 55 da Lei nº 9.784/1999."]
  ]],
  ["Direito Penal", "Aplicação da lei penal", "Tempo do crime e lei penal no tempo", "alta", "pf-superior", [roles.pf], "Polícia Federal", sources.penal, [
    ["Considera-se praticado o crime no momento da ação ou omissão, ainda que outro seja o momento do resultado.", "A", "O Código Penal adota a teoria da atividade para o tempo do crime."],
    ["A lei penal mais grave retroage para alcançar fatos anteriores à sua vigência quando houver interesse público.", "B", "A lei penal não retroage, salvo para beneficiar o réu."],
    ["Ninguém pode ser punido por fato que lei posterior deixa de considerar crime.", "A", "A abolitio criminis extingue a punibilidade dos fatos anteriores."]
  ]],
  ["Direito Processual Penal", "Inquérito policial", "Características e finalidade", "média", "pf-superior", [roles.pf], "Polícia Federal", sources.procedure, [
    ["O inquérito policial é procedimento administrativo destinado à apuração da infração penal e de sua autoria.", "A", "Sua finalidade é fornecer elementos informativos para a persecução penal."],
    ["O inquérito policial é indispensável para o oferecimento de toda denúncia pelo Ministério Público.", "B", "A denúncia pode ser oferecida quando houver outros elementos informativos suficientes."],
    ["Nos crimes de ação pública, o inquérito policial pode ser iniciado de ofício pela autoridade policial, observadas as hipóteses legais.", "A", "O Código de Processo Penal prevê a instauração de ofício em crimes de ação pública incondicionada."]
  ]],
  ["Raciocínio Lógico", "Proposições e equivalências", "Condicional e contrapositiva", "média", "abin-superior", [roles.abin], "ABIN", sources.abin, [
    ["A contrapositiva de 'se P, então Q' é 'se não Q, então não P'.", "A", "Uma condicional é logicamente equivalente à sua contrapositiva."],
    ["A negação de 'P e Q' é 'não P e não Q'.", "B", "Pelas leis de De Morgan, a negação é 'não P ou não Q'."],
    ["A proposição 'P ou Q' é falsa somente quando P e Q são ambas falsas.", "A", "Trata-se do conectivo ou inclusivo usual em lógica proposicional."]
  ]],
  ["Banco de Dados", "SQL", "Consultas, filtros e agregações", "média", "abin-superior", [roles.abin], "ABIN", sources.abin, [
    ["A cláusula WHERE filtra linhas antes da formação dos grupos em uma consulta SQL.", "A", "WHERE restringe as linhas; HAVING é usado para condições sobre grupos."],
    ["A função COUNT(coluna) contabiliza valores nulos presentes na coluna.", "B", "COUNT(coluna) ignora valores nulos; COUNT(*) conta as linhas."],
    ["Uma junção INNER JOIN retorna apenas linhas que atendem à condição de correspondência entre as tabelas.", "A", "Linhas sem correspondência não aparecem em uma INNER JOIN."]
  ]],
  ["Banco de Dados", "Modelagem de dados", "Chaves e normalização", "média", "abin-superior", [roles.abin], "ABIN", sources.abin, [
    ["Uma chave primária identifica de forma única cada registro de uma tabela.", "A", "A unicidade é uma propriedade central da chave primária."],
    ["Uma chave estrangeira impede qualquer relacionamento entre tabelas distintas.", "B", "Ela representa e ajuda a preservar relacionamentos entre tabelas."],
    ["A normalização busca reduzir redundâncias e anomalias de inserção, atualização e exclusão.", "A", "Esse é um dos objetivos do processo de normalização."]
  ]],
  ["Engenharia de Software", "Requisitos", "Requisitos funcionais e não funcionais", "média", "abin-superior", [roles.abin], "ABIN", sources.abin, [
    ["Um requisito funcional descreve um serviço ou comportamento que o sistema deve fornecer.", "A", "Requisitos funcionais descrevem capacidades do sistema."],
    ["Desempenho, disponibilidade e segurança são exemplos de requisitos estritamente funcionais.", "B", "Esses atributos são normalmente classificados como requisitos não funcionais."],
    ["Critérios de aceitação ajudam a tornar verificável a implementação de uma história de usuário.", "A", "Eles estabelecem condições objetivas para aceitar a entrega."]
  ]],
  ["Engenharia de Software", "Testes de software", "Testes unitários, integração e regressão", "média", "abin-superior", [roles.abin], "ABIN", sources.abin, [
    ["Testes unitários verificam unidades isoladas de código, como funções ou classes.", "A", "O objetivo é validar o menor componente testável de forma isolada."],
    ["Testes de regressão são executados apenas antes da primeira entrega do sistema.", "B", "Eles verificam se mudanças introduziram falhas em funcionalidades existentes."],
    ["Testes de integração avaliam a comunicação entre componentes ou serviços do sistema.", "A", "Eles identificam problemas nas interfaces e interações entre partes integradas."]
  ]],
  ["Redes", "Modelo TCP/IP", "Protocolos e camadas", "média", "abin-superior", [roles.abin], "ABIN", sources.abin, [
    ["O protocolo TCP oferece transporte orientado à conexão e mecanismos de controle de fluxo.", "A", "TCP estabelece conexão e busca entrega confiável dos dados."],
    ["O DNS tem como função principal atribuir endereços IP automaticamente aos hosts de uma rede.", "B", "Essa atribuição é função típica do DHCP; DNS resolve nomes."],
    ["O endereço IP é utilizado para identificar interfaces e permitir roteamento entre redes.", "A", "O IP opera na camada de internet do modelo TCP/IP."]
  ]],
  ["Segurança da Informação", "Criptografia e acesso", "Confidencialidade, integridade e autenticação", "alta", "abin-superior", [roles.abin], "ABIN", sources.abin, [
    ["A criptografia simétrica utiliza a mesma chave para cifrar e decifrar uma mensagem.", "A", "O mesmo segredo é compartilhado pelas partes autorizadas."],
    ["A autenticação multifator reduz o risco de acesso indevido ao exigir fatores independentes de verificação.", "A", "A combinação de fatores aumenta a segurança do processo de autenticação."],
    ["Uma função de hash reversível é adequada para armazenar senhas em texto claro.", "B", "Funções de hash são unidirecionais; senhas devem ser protegidas com hash e salt." ]
  ]],
  ["Legislação de Inteligência", "SISBIN e ABIN", "Finalidade e competências", "alta", "abin-superior", [roles.abin], "ABIN", sources.intelligence, [
    ["O SISBIN tem por finalidade fornecer subsídios ao Presidente da República nos assuntos de interesse nacional.", "A", "A finalidade consta da Lei nº 9.883/1999."],
    ["A ABIN é o órgão central do Sistema Brasileiro de Inteligência.", "A", "A Lei nº 9.883/1999 atribui essa posição à ABIN."],
    ["A atividade de inteligência é exercida sem observância dos direitos e garantias individuais.", "B", "A lei determina que a atividade preserve direitos e garantias individuais e demais dispositivos constitucionais."]
  ]],
  ["Português", "Concordância verbal", "Sujeito e flexão do verbo", "média", "marinha-escola-naval", [roles.naval], "Forças Armadas", sources.navy, [
    ["Na oração 'Faltam dois dias para a prova', o verbo concorda com o sujeito 'dois dias'.", "A", "O núcleo do sujeito está no plural, portanto o verbo também fica no plural."],
    ["Em 'Havia muitos candidatos na sala', a forma plural 'haviam' é obrigatória.", "B", "No sentido de existir, o verbo haver é impessoal e permanece no singular."],
    ["Na oração 'Mais de um candidato faltou', o verbo pode permanecer no singular.", "A", "Com a expressão 'mais de um', a concordância usual é no singular."]
  ]],
  ["Matemática", "Proporções e porcentagens", "Razão, regra de três e percentuais", "média", "marinha-escola-naval", [roles.naval], "Forças Armadas", sources.navy, [
    ["Um desconto de 20% aplicado a R$ 200 resulta em preço final de R$ 160.", "A", "Vinte por cento de 200 é 40; subtraindo-se 40, obtém-se 160."],
    ["Se 4 trabalhadores executam uma tarefa em 6 dias, 8 trabalhadores, com mesma produtividade, precisarão de 12 dias.", "B", "Dobrar o número de trabalhadores reduz o tempo pela metade: 3 dias."],
    ["A razão entre 15 e 5 é igual a 3.", "A", "A razão é obtida pela divisão de 15 por 5."]
  ]],
  ["Física", "Mecânica", "Movimento, força e energia", "alta", "marinha-escola-naval", [roles.naval], "Forças Armadas", sources.navy, [
    ["A velocidade média é calculada pela razão entre o deslocamento e o intervalo de tempo correspondente.", "A", "Essa é a definição de velocidade média em cinemática."],
    ["A unidade de força no Sistema Internacional é o joule.", "B", "A unidade de força é o newton; joule é unidade de energia."],
    ["Em um sistema isolado, a quantidade de movimento total é conservada.", "A", "A conservação da quantidade de movimento decorre da ausência de força externa resultante."]
  ]],
  ["Legislação Militar", "Organização das Forças Armadas", "Hierarquia, disciplina e destinação", "alta", "exercito-oficiais", [roles.exercito], "Forças Armadas", sources.military, [
    ["As Forças Armadas são constituídas pela Marinha, pelo Exército e pela Aeronáutica.", "A", "A Constituição Federal estabelece expressamente essa composição."],
    ["A hierarquia e a disciplina são bases institucionais das Forças Armadas.", "A", "O art. 142 da Constituição prevê essas bases institucionais."],
    ["O serviço militar é facultativo para todos os brasileiros, sem exceção prevista em lei.", "B", "A Constituição trata o serviço militar como obrigatório nos termos da lei."]
  ]],
  ["Segurança Cibernética", "Resposta a incidentes", "Detecção, contenção e recuperação", "alta", "fab-oficiais", [roles.fab], "Forças Armadas", sources.navy, [
    ["A contenção de um incidente busca limitar seu impacto antes das etapas de erradicação e recuperação.", "A", "A contenção reduz a propagação ou o dano enquanto a causa é tratada."],
    ["Registros de eventos e horários não são relevantes para investigar um incidente de segurança.", "B", "Logs e marcações de tempo são evidências importantes para análise e resposta."],
    ["O plano de resposta a incidentes deve definir responsabilidades e canais de comunicação.", "A", "Papéis e comunicação reduzem atrasos e decisões conflitantes durante o incidente."]
  ]]
];

const questions = [];
let counter = 1;
for (const [subject, topic, subtopic, difficulty, examId, targetRoles, organization, source, models] of specs) {
  const exam = exams.find((item) => item.id === examId);
  for (const [statement, answer, commentary] of models) {
    questions.push({
      id: `CUR${String(counter).padStart(3, "0")}`,
      examId,
      board: exam.board,
      organization,
      year: 2026,
      targetRoles,
      subject,
      topic,
      subtopic,
      difficulty,
      statement,
      options: [{ id: "A", text: "Certo" }, { id: "B", text: "Errado" }],
      answer,
      commentary,
      sourceLabel: source.label,
      sourceUrl: source.url
    });
    counter += 1;
  }
}

fs.writeFileSync(out, JSON.stringify({ generatedAt: "2026-08-29", exams, questions }, null, 2), "utf8");
console.log(`questions=${questions.length}`);
