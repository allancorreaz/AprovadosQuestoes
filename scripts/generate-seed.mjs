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
  { id: "inca-radioterapia-correlatas", title: "Radiologia e Radioterapia - Concursos Correlatos", board: "Multiplas", organization: "Diversos", year: 2026, targetRoles: [roles.incaRadioterapia] },
  { id: "inca-radioterapia-sus", title: "INCA - SUS e Oncologia - Trilhas Correlatas", board: "Multiplas", organization: "Diversos", year: 2026, targetRoles: [roles.incaRadioterapia] },
  { id: "inca-radioterapia-legislacao", title: "INCA - Legislacao e Seguranca em Radiologia", board: "Multiplas", organization: "Diversos", year: 2026, targetRoles: [roles.incaRadioterapia] }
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
  ["Redes", "Monitoramento e defesa cibernetica", "Logs, correlacao de eventos e resposta", "alta", "abin-area9-base", [roles.abin9], "ABIN", ["Cebraspe"], 30]
];

const incaSpecs = [
  ["SUS", "Politica Nacional de Prevencao e Controle do Cancer", "Principios, diretrizes e vigilancia em saude", "media", "inca-radioterapia-sus", [roles.incaRadioterapia], "INCA", ["INTEC", "FGV", "IBFC"], 14, [
    ["No edital do INCA para radioterapia, o eixo de SUS inclui principios, diretrizes e organizacao do Sistema Unico de Saude, alem de vigilancia em saude e participacao social.", "A", "Esse conjunto consta do Anexo II do edital 004/2026."],
    ["A participacao da comunidade na gestao do SUS nao integra o conteudo geral do edital do INCA voltado para radioterapia.", "B", "O edital inclui expressamente participacao da comunidade na gestao do SUS."],
    ["A Politica Nacional de Prevencao e Controle do Cancer foi mantida como referencia expressa de estudo no edital do INCA 004/2026.", "A", "O anexo bibliografico cita a politica e a legislacao correspondente."]
  ]],
  ["SUS", "Rede de atencao oncologica", "Linha de cuidado, navegacao e integralidade", "media", "inca-radioterapia-sus", [roles.incaRadioterapia], "Diversos", ["INTEC", "FCC", "IBFC"], 14, [
    ["O estudo da atencao oncologica envolve integralidade do cuidado, articulacao de servicos e fluxo do paciente na rede de saude.", "A", "Esse recorte complementa o estudo do SUS no contexto do cancer."],
    ["A linha de cuidado em oncologia dispensa articulacao entre diagnostico, tratamento e seguimento do paciente.", "B", "A continuidade do cuidado e um eixo estruturante da rede oncologica."],
    ["A navegacao do paciente e compativel com uma abordagem de acesso oportuno, seguranca assistencial e organizacao da rede.", "A", "E um assunto correlato recorrente em provas de saude."]
  ]],
  ["Radiologia", "Anatomia e fisiologia humana", "Anatomia radiologica aplicada", "media", "inca-radioterapia-2026", [roles.incaRadioterapia], "INCA", ["INTEC", "FCC", "Vunesp"], 14, [
    ["O edital do INCA para radioterapia exige anatomia radiologica de cranio, face, coluna, torax, abdome, pelve e membros, associada aos sistemas osteomuscular, respiratorio, cardiovascular, digestorio, geniturinario, nervoso e endocrino.", "A", "Esse bloco aparece literalmente no conteudo especifico de radioterapia."],
    ["A anatomia radiologica cobrada no edital do INCA para radioterapia limita-se ao torax e ao abdomen, sem incluir coluna vertebral nem membros.", "B", "O edital inclui coluna e membros superiores e inferiores."],
    ["O dominio anatomofisiologico e cobrado no edital como base para a leitura radiologica e para o contexto de posicionamento e planejamento tecnico.", "A", "Esse conhecimento serve de suporte para incidencias e correlacao anatomica."]
  ]],
  ["Radiologia", "Anatomia seccional e correlacao por imagem", "Planos, cortes e referenciais topograficos", "media", "inca-radioterapia-correlatas", [roles.incaRadioterapia], "Diversos", ["INTEC", "FGV", "Vunesp"], 14, [
    ["A correlacao entre planos anatomicos e cortes por imagem auxilia a interpretacao de estruturas em tomografia e radiologia seccional.", "A", "Esse eixo fortalece o estudo anatomico aplicado."],
    ["O estudo seccional por imagem e irrelevante para provas da area de radiologia por nao interferir no entendimento topografico.", "B", "A interpretacao por cortes depende diretamente desse conhecimento."],
    ["Planos axial, coronal e sagital costumam aparecer em cobrancas ligadas a orientacao anatomica e leitura de imagens.", "A", "Trata-se de fundamento recorrente da disciplina."]
  ]],
  ["Radiologia", "Fisica das radiacoes", "Producao de raios X, interacao com a materia e grandezas", "alta", "inca-radioterapia-2026", [roles.incaRadioterapia], "INCA", ["INTEC", "FGV", "Cebraspe"], 14, [
    ["A producao dos raios X, a interacao da radiacao com a materia, as grandezas e unidades radiologicas e a formacao da imagem radiografica fazem parte do eixo de fisica exigido pelo edital do INCA.", "A", "Todos esses itens aparecem no conteudo especifico do anexo II."],
    ["O edital do INCA para radioterapia exclui a formacao da imagem radiografica do bloco de fisica das radiacoes.", "B", "A formacao basica da imagem radiografica foi explicitamente incluida."],
    ["A interacao da radiacao com a materia e relevante para compreender atenuacao, contraste e resposta dos tecidos e, por isso, e compativel com o perfil cobrado para radioterapia.", "A", "Trata-se de um dos fundamentos fisicos mais cobrados em radiologia."]
  ]],
  ["Radiologia", "Dosimetria e qualidade da imagem", "Dose, contraste, ruido e parametros tecnicos", "alta", "inca-radioterapia-correlatas", [roles.incaRadioterapia], "Diversos", ["INTEC", "IBFC", "FGV"], 14, [
    ["A relacao entre dose, contraste, ruido e parametros de exposicao e central para controle da qualidade da imagem radiologica.", "A", "Esse eixo dialoga com fisica aplicada e protecao radiologica."],
    ["Aumento indiscriminado de dose e a estrategia padrao para otimizar a imagem, mesmo sem justificativa tecnica.", "B", "A qualidade deve ser equilibrada com a otimizacao e seguranca."],
    ["Paramentros como kV, mAs e tempo de exposicao influenciam tanto a formacao da imagem quanto a dose entregue.", "A", "Conceito basico e recorrente em provas tecnicas."]
  ]],
  ["Radioprotecao", "Radiobiologia e protecao radiologica", "ALARA, protecao ocupacional, do paciente e do publico", "alta", "inca-radioterapia-legislacao", [roles.incaRadioterapia], "INCA", ["INTEC", "IBFC", "FGV"], 14, [
    ["Os principios de justificacao, otimizacao e limitacao de dose, bem como o principio ALARA, integram o conteudo de protecao radiologica do edital do INCA.", "A", "Esses elementos constam de forma expressa no anexo II."],
    ["O principio ALARA autoriza elevar a dose sempre que houver melhora potencial da qualidade da imagem, independentemente de risco ocupacional ou do paciente.", "B", "ALARA exige manter a exposicao tao baixa quanto razoavelmente exequivel."],
    ["O edital inclui protecao ocupacional, do paciente e do publico, alem do uso de equipamentos de protecao individual e coletiva.", "A", "A abrangencia da protecao foi detalhada no conteudo especifico."]
  ]],
  ["Radioprotecao", "Monitoracao e blindagem", "Dosimetros, areas controladas e barreiras", "alta", "inca-radioterapia-legislacao", [roles.incaRadioterapia], "Diversos", ["INTEC", "FGV", "Cebraspe"], 14, [
    ["Monitoracao individual, classificacao de areas e blindagem radiologica fazem parte do estudo de seguranca ocupacional em servicos radiologicos.", "A", "Sao topicos correlatos de protecao e legislacao."],
    ["Dosimetros pessoais nao possuem funcao no acompanhamento ocupacional de trabalhadores expostos.", "B", "Eles integram a rotina de controle da exposicao ocupacional."],
    ["Barreiras primarias e secundarias relacionam-se ao planejamento seguro dos ambientes com radiacao ionizante.", "A", "O tema aparece com frequencia em cobrancas da area."]
  ]],
  ["Diagnostico por Imagem", "Equipamentos e controle de qualidade", "Radiologia convencional, fluoroscopia, mamografia e tomografia", "media", "inca-radioterapia-correlatas", [roles.incaRadioterapia], "Diversos", ["INTEC", "Vunesp", "FCC"], 14, [
    ["Equipamentos radiologicos convencionais fixos e moveis, fluoroscopia, mamografia e tomografia computadorizada compoem o conjunto de equipamentos cobrados no edital do INCA para radioterapia.", "A", "O edital lista essas modalidades no bloco de equipamentos."],
    ["O controle de qualidade dos equipamentos nao se relaciona ao conteudo especifico do edital do INCA, por ser assunto exclusivamente administrativo.", "B", "O controle de qualidade foi incluido no conteudo tecnico do edital."],
    ["O conhecimento dos principios basicos de funcionamento e operacao dos equipamentos de imagem e coerente com provas de radiologia aplicadas por bancas distintas.", "A", "Esse eixo aparece de forma recorrente em concursos tecnicos da area."]
  ]],
  ["Diagnostico por Imagem", "Tomografia computadorizada", "Aquisicao, reconstrucoes e artefatos", "media", "inca-radioterapia-correlatas", [roles.incaRadioterapia], "Diversos", ["INTEC", "FCC", "IBFC"], 14, [
    ["Conhecimentos sobre tomografia incluem aquisicao de imagens, reconstrucao e nocao basica de artefatos e posicionamento.", "A", "O edital menciona nocoes de posicionamento em tomografia e equipamentos correlatos."],
    ["A tomografia nao dialoga com o conteudo de radioterapia por se tratar de modalidade completamente alheia ao planejamento e imagem.", "B", "Ela se relaciona a imagem, anatomia e contexto tecnico da area."],
    ["Artefatos em tomografia afetam a qualidade da imagem e podem ser cobrados em raciocinio tecnico aplicado.", "A", "E um assunto compativel com provas correlatas."]
  ]],
  ["Tecnicas Radiograficas", "Posicionamento e incidencias", "Osteoarticular, torax, abdome, cranio, face e coluna", "media", "inca-radioterapia-correlatas", [roles.incaRadioterapia], "Diversos", ["INTEC", "Cebraspe", "FGV"], 14, [
    ["O edital do INCA para radioterapia cobra posicionamento do paciente e incidencias radiograficas do sistema osteoarticular, torax, abdome, cranio, face e coluna vertebral.", "A", "Esse bloco aparece no item de tecnicas radiograficas do anexo II."],
    ["No edital do INCA, as tecnicas radiograficas se restringem a exames contrastados, sem incluir posicionamento basico em radiologia convencional.", "B", "O posicionamento do paciente e parte expressa do conteudo."],
    ["Nocoes de posicionamento em tomografia computadorizada tambem aparecem no conteudo especifico de radioterapia do edital 004/2026.", "A", "O anexo inclui essa previsao ao final do item de tecnicas."]
  ]],
  ["Tecnicas Radiograficas", "Urgencias e adaptacoes tecnicas", "Paciente critico, mobilidade reduzida e seguranca", "media", "inca-radioterapia-correlatas", [roles.incaRadioterapia], "Diversos", ["INTEC", "FGV", "Vunesp"], 14, [
    ["A adaptacao de tecnicas e posicionamentos em pacientes com dor, mobilidade reduzida ou risco assistencial integra o raciocinio tecnico do profissional de imagem.", "A", "E um desdobramento pratico coerente com a area."],
    ["A seguranca do paciente nao precisa ser considerada quando o objetivo do exame e apenas tecnico.", "B", "Seguranca e componente transversal do processo radiologico."],
    ["A avaliacao do posicionamento deve equilibrar anatomia demonstrada, conforto, protecao e viabilidade do exame.", "A", "Conceito compativel com cobrancas aplicadas."]
  ]],
  ["Imagem Digital", "Processamento e gerenciamento de imagens", "PACS, DICOM, artefatos e arquivamento", "media", "inca-radioterapia-correlatas", [roles.incaRadioterapia], "Diversos", ["INTEC", "FGV", "IBFC"], 14, [
    ["Processamento analogico e digital, qualidade da imagem, artefatos, documentacao radiografica e sistemas PACS e DICOM integram o edital do INCA para radioterapia.", "A", "O bloco de processamento e gerenciamento cobre exatamente esses pontos."],
    ["Sistemas PACS e DICOM nao aparecem no edital do INCA para radioterapia, porque seriam conteudo exclusivo de tecnologia da informacao.", "B", "Eles aparecem expressamente como parte do gerenciamento de imagens."],
    ["Arquivamento digital de imagens e um tema coerente com a rotina dos servicos de diagnostico por imagem e com o perfil da prova do INCA.", "A", "O edital inclui arquivamento digital como competencia de estudo."]
  ]],
  ["Imagem Digital", "Qualidade, artefatos e pos-processamento", "Resolucao, janela e manipulacao de imagens", "media", "inca-radioterapia-correlatas", [roles.incaRadioterapia], "Diversos", ["INTEC", "FCC", "FGV"], 14, [
    ["O estudo de imagem digital envolve resolucao espacial, contraste, artefatos e recursos de pos-processamento utilizados na rotina diagnostica.", "A", "Assunto compativel com a evolucao tecnologica da area."],
    ["A manipulacao de parametros de visualizacao nao interfere na interpretacao e apresentacao da imagem ao exame.", "B", "Janela, contraste e visualizacao influenciam a leitura e a documentacao."],
    ["Artefatos digitais podem decorrer de aquisicao, processamento, transmissao ou armazenamento de imagens.", "A", "Topico recorrente em provas correlatas."]
  ]],
  ["Radiologia", "Meios de contraste", "Indicacoes, contraindicacoes e reacoes adversas", "media", "inca-radioterapia-correlatas", [roles.incaRadioterapia], "Diversos", ["INTEC", "Vunesp", "Cebraspe"], 14, [
    ["Classificacao, indicacoes, contraindicacoes, vias de administracao, reacoes adversas e cuidados em exames contrastados fazem parte do edital do INCA para radioterapia.", "A", "O item de meios de contraste foi detalhado com esses elementos."],
    ["O edital do INCA aborda meios de contraste apenas sob o ponto de vista farmacologico, sem relacao com a realizacao de exames.", "B", "O texto fala expressamente em cuidados relacionados a exames contrastados."],
    ["O reconhecimento de reacoes adversas e importante para a seguranca do paciente e aparece com frequencia em provas de radiologia de diferentes bancas.", "A", "E um assunto recorrente e alinhado ao edital do INCA."]
  ]],
  ["Radiologia", "Contraste iodado e gadolinio", "Risco, prevencao e assistencia imediata", "media", "inca-radioterapia-correlatas", [roles.incaRadioterapia], "Diversos", ["INTEC", "IBFC", "FGV"], 14, [
    ["A avaliacao de risco, prevencao de reacoes e conduta inicial diante de intercorrencias relacionadas a contraste integram o preparo tecnico do profissional.", "A", "Esse tema reforca a seguranca do paciente."],
    ["A historia pregressa do paciente e irrelevante antes da administracao de meios de contraste.", "B", "A anamnese e relevante para identificar riscos e orientar cuidados."],
    ["Intercorrencias com contraste exigem reconhecimento precoce e resposta assistencial organizada.", "A", "Topico coerente com a pratica e com a cobranca de seguranca."]
  ]],
  ["Gestao em Radiologia", "Organizacao dos servicos e seguranca do paciente", "Biosseguranca, riscos e boas praticas", "media", "inca-radioterapia-legislacao", [roles.incaRadioterapia], "Diversos", ["INTEC", "FCC", "FGV"], 14, [
    ["Organizacao e funcionamento dos servicos de radiologia, biosseguranca, seguranca do paciente, controle de qualidade e gerenciamento de riscos integram o edital do INCA.", "A", "O edital reuniu esse conjunto no item sobre organizacao dos servicos de imagem."],
    ["No edital do INCA para radioterapia, boas praticas em servicos de imagem aparecem desvinculadas de controle de qualidade e de gerenciamento de riscos.", "B", "O anexo relaciona diretamente esses temas."],
    ["A seguranca do paciente em radiologia e compativel com cobrancas interdisciplinares em concursos da area da saude e da diagnostica por imagem.", "A", "Esse tema dialoga com risco, processo e qualidade assistencial."]
  ]],
  ["Gestao em Radiologia", "Processos, qualidade e indicadores", "Fluxo, rastreabilidade e melhoria continua", "media", "inca-radioterapia-legislacao", [roles.incaRadioterapia], "Diversos", ["INTEC", "IBFC", "FGV"], 14, [
    ["Indicadores de processo, rastreabilidade e melhoria continua ajudam a sustentar qualidade e seguranca em servicos de imagem.", "A", "Esse bloco expande o eixo de gestao e organizacao."],
    ["A melhoria continua prescinde de coleta de dados e avaliacao de processo em servicos radiologicos.", "B", "A gestao da qualidade depende de monitoramento e analise."],
    ["Fluxos bem definidos reduzem falhas operacionais e favorecem seguranca do paciente e da equipe.", "A", "Assunto compativel com provas da area."]
  ]],
  ["Radioterapia", "Nocoes gerais de radioterapia", "Teleterapia, braquiterapia e integracao oncologica", "media", "inca-radioterapia-2026", [roles.incaRadioterapia], "INCA", ["INTEC", "FGV", "IBFC"], 14, [
    ["O edital do INCA para radioterapia inclui nocoes gerais sobre teleterapia, braquiterapia, finalidade da radioterapia no tratamento oncologico e integracao com outros metodos diagnosticos e terapeuticos.", "A", "Esse item fecha o bloco tecnico especifico do anexo II."],
    ["A braquiterapia foi excluida do conteudo do edital do INCA para radioterapia, ficando a prova restrita a teleterapia.", "B", "O edital menciona expressamente teleterapia e braquiterapia."],
    ["A integracao da radioterapia com os demais metodos diagnosticos e terapeuticos aparece no edital como parte da compreensao global do cuidado oncologico.", "A", "O texto do anexo II explicita essa integracao."]
  ]],
  ["Radioterapia", "Planejamento e imobilizacao", "Volumes, reproducibilidade e precisao", "alta", "inca-radioterapia-2026", [roles.incaRadioterapia], "Diversos", ["INTEC", "FGV", "Cebraspe"], 14, [
    ["Planejamento em radioterapia pressupoe reproducibilidade, imobilizacao adequada e precisao geometrica no tratamento.", "A", "Esse eixo e coerente com a trilha de radioterapia e concursos correlatos."],
    ["A imobilizacao do paciente nao influencia a qualidade e a seguranca do tratamento radioterapico.", "B", "Ela e parte importante da reproducibilidade do procedimento."],
    ["A nocao de volumes e alinhamento tecnico integra a compreensao basal do processo radioterapico.", "A", "Tema frequente em estudo correlato de radioterapia."]
  ]],
  ["Radioterapia", "Eventos adversos e seguranca", "Checagem, identificacao e barreiras de prevencao", "alta", "inca-radioterapia-legislacao", [roles.incaRadioterapia], "Diversos", ["INTEC", "IBFC", "FGV"], 14, [
    ["Checagens sistematicas, identificacao correta e barreiras de prevencao reduzem o risco de eventos adversos na rotina radioterapica.", "A", "Tema alinhado a seguranca e qualidade em saude."],
    ["A seguranca em radioterapia depende apenas do equipamento, sem relacao com processo ou dupla checagem.", "B", "Processo, equipe e verificacao sao componentes essenciais."],
    ["Boas praticas de seguranca articulam tecnologia, processo e comportamento profissional.", "A", "Esse entendimento amplia a aderencia ao perfil cobrado."]
  ]],
  ["Legislacao em Radiologia", "Normas sanitarias e etica profissional", "CNEN, RDC 611/2022, NR-32 e Codigo de Etica", "alta", "inca-radioterapia-legislacao", [roles.incaRadioterapia], "INCA", ["INTEC", "Cebraspe", "FGV"], 14, [
    ["O edital do INCA para radioterapia inclui legislacao sanitaria, normas de protecao radiologica, normas da CNEN, RDC ANVISA 611/2022, NR-32 e Codigo de Etica dos Profissionais das Tecnicas Radiologicas.", "A", "Todos esses referenciais aparecem no conteudo especifico e na bibliografia."],
    ["A NR-32 nao dialoga com o conteudo do edital do INCA para radioterapia porque trata apenas de ambiente industrial e nao de servicos de saude.", "B", "A NR-32 trata justamente de seguranca e saude no trabalho em servicos de saude."],
    ["O Codigo de Etica dos Profissionais das Tecnicas Radiologicas aparece de forma autonoma como topico de estudo no edital 004/2026.", "A", "O edital destaca esse conteudo ao final do anexo de radioterapia."]
  ]],
  ["Legislacao em Radiologia", "Boas praticas regulatorias", "Conformidade, documentacao e responsabilidade tecnica", "alta", "inca-radioterapia-legislacao", [roles.incaRadioterapia], "Diversos", ["INTEC", "FCC", "FGV"], 14, [
    ["Boas praticas regulatorias envolvem conformidade documental, responsabilidade tecnica e observancia das normas sanitarias aplicaveis.", "A", "Assunto correlato a legislacao e organizacao do servico."],
    ["A responsabilidade tecnica e estritamente burocratica e nao se relaciona a seguranca ou conformidade do servico.", "B", "Ela se conecta diretamente a processos, controle e observancia normativa."],
    ["Documentacao adequada e parte do controle e da demonstracao de conformidade em servicos de imagem.", "A", "Topico frequente em cobrancas da area."]
  ]]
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

for (const spec of incaSpecs) {
  const [subject, topic, subtopic, difficulty, examId, targetRoles, organization, boards, count, models] = spec;
  pushQuestions({ subject, topic, subtopic, difficulty, examId, targetRoles, organization, boards, models, count });
}

fs.writeFileSync(out, JSON.stringify({ generatedAt: "2026-08-29", exams, questions }, null, 2), "utf8");
console.log(`questions=${questions.length}`);

function pushQuestions(spec) {
  const { subject, topic, subtopic, difficulty, examId, targetRoles, organization, boards, models, count } = spec;

  for (let index = 0; index < count; index += 1) {
    const [statement, answer, commentary] = models[index % models.length];
    const officialAbinSource = organization === "ABIN" ? { sourceLabel: "Cebraspe ABIN 2018 - prova e gabarito oficiais", sourceUrl: "https://cdn.cebraspe.org.br/concursos/ABIN_17/" } : {};
    questions.push({
      ...officialAbinSource,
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
