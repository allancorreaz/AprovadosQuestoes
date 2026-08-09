# AprovadosQuestoes

AprovadosQuestoes e uma plataforma de estudo para concursos com foco em questoes por banca, cargo, disciplina, assunto, ano e prova, com trilhas dedicadas para PF, ABIN e INCA Radioterapia.

A interface foi remodelada para ficar mais proxima de uma plataforma de questoes: painel de treino, filtros multiplos dependentes, simulados nomeados, cronometro por sessao e por questao, revisao de erros e biblioteca publica de PDFs e editais.

## O que esse projeto entrega hoje

- frontend estatico com visual de plataforma de questoes
- API em Cloudflare Workers
- banco em Cloudflare D1
- filtros multiplos por cargo, prova, banca, disciplina, assunto e ano
- dependencia entre disciplina e assuntos
- simulados, provas e listas nomeadas
- historico local no navegador
- biblioteca aberta de editais e provas em PDF ou paginas oficiais
- scripts para gerar base, preparar importacao no D1, revisar fontes abertas e fazer backup local

## Arquitetura

```text
frontend estatico -> Worker API -> Cloudflare D1
                    \-> biblioteca publica de PDFs/editais
```

A base completa nao vai no bundle publico. O frontend consome filtros e questoes pela API do Worker, que consulta o D1.

## Estrutura do projeto

```text
.
├── app.js
├── index.html
├── library.json
├── styles.css
├── worker/
│   └── index.mjs
├── db/
│   ├── schema.sql
│   └── seed.sql
├── data/
│   ├── imports/
│   └── source-manifest.json
├── scripts/
│   ├── backup-project.ps1
│   ├── build-data.mjs
│   ├── generate-d1-seed.mjs
│   ├── generate-seed.mjs
│   ├── install-backup-task.ps1
│   ├── lint-data.mjs
│   ├── prepare-static.mjs
│   ├── serve.mjs
│   └── sync-open-sources.mjs
└── wrangler.toml
```

## Scripts principais

```bash
npm run generate:seed
npm run build:data
npm run lint:data
npm run generate:d1-seed
npm run sync:open
npm run backup:run
npm run backup:install
npm run build
npm run serve
```

## O que cada script faz

- `npm run generate:seed`: recria a base local de questoes tematicas.
- `npm run build:data`: consolida a base em `data/questions.generated.json` para uso interno.
- `npm run lint:data`: valida o dataset consolidado.
- `npm run generate:d1-seed`: transforma o dataset em SQL para importacao no D1.
- `npm run sync:open`: verifica links das fontes abertas cadastradas e grava um relatorio em `outputs/open-sources-report.json`.
- `npm run backup:run`: cria um backup ZIP local do projeto em `C:\Projetos\Backups\AprovadosQuestoes`.
- `npm run backup:install`: registra no Windows uma tarefa automatica para backup ao iniciar o sistema.
- `npm run build`: gera a pasta `dist/` com os assets publicos.
- `npm run serve`: sobe um servidor local simples para inspecao do frontend estatico.

## Fluxo recomendado para atualizar a base

```bash
npm run generate:seed
npm run build:data
npm run lint:data
npm run generate:d1-seed
npm run sync:open
```

## Como publicar na Cloudflare

### 1. Gerar base e SQL

```bash
npm run build:data
npm run generate:d1-seed
```

### 2. Aplicar schema no D1 remoto

```bash
wrangler d1 execute aprovados-questoes --remote --file=db/schema.sql
```

### 3. Importar a base no D1 remoto

```bash
wrangler d1 execute aprovados-questoes --remote --file=db/seed.sql
```

### 4. Gerar o frontend estatico

```bash
npm run build
```

### 5. Fazer o deploy

```bash
wrangler deploy
```

## Biblioteca publica de PDFs e editais

O arquivo `library.json` alimenta a vitrine publica do site com materiais abertos, como:

- edital do INCA Radioterapia 004/2026
- pagina oficial da PF com provas e gabaritos anteriores
- edital historico de Agente da PF
- edital recente da PF no Cebraspe
- referencias publicas de ABIN

A ideia aqui e exibir apenas materiais publicos e oficiais, sem colocar conteudo privado ou arquivos sensiveis dentro do repositório.

## Backup automatico no Windows

Para instalar o backup automatico no boot do Windows:

```bash
npm run backup:install
```

Para executar um backup manual:

```bash
npm run backup:run
```

O backup gera um ZIP do projeto em:

```text
C:\Projetos\Backups\AprovadosQuestoes
```

## O que pode ir para o GitHub

Seguro para publicar:

- `app.js`
- `index.html`
- `styles.css`
- `library.json`
- `worker/`
- `db/schema.sql`
- `scripts/`
- `README.md`
- `wrangler.toml` sem credenciais secretas
- `data/source-manifest.json`

## O que nao deve ir para o GitHub

- `.wrangler/`
- `data/questions.seed.json`
- `data/questions.generated.json`
- `db/seed.sql`
- `.env`
- tokens, cookies e chaves
- backups zipados
- materiais privados sem permissao de redistribuicao

## Seguranca

- o repositório atual nao deve expor credenciais
- a base consolidada de questoes continua fora do GitHub
- os bindings do Cloudflare ficam no `wrangler.toml`, mas sem segredo algum
- o frontend nao leva o dataset inteiro junto no bundle publico

## Situacao atual da base local

Na geracao mais recente, a base consolidada local chegou a:

- 700 questoes
- 20 disciplinas
- 45 assuntos
- 10 provas ou trilhas

## Proximos passos naturais

- autenticação e progresso por usuario
- favoritos e caderno de erros mais avancado
- importador real de novos pacotes JSON em `data/imports/`
- ranking por disciplina, banca e assunto
- provas em modo tela cheia

## Login, contas e administrador

A aplicação possui uma primeira camada funcional de autenticação no Cloudflare Worker:

- cadastro com e-mail, nome e senha forte;
- senha armazenada com sal e hash PBKDF2;
- sessão por cookie `HttpOnly`, `Secure` e `SameSite=Lax`;
- painel administrativo para listar usuários cadastrados.

Para uma conta nascer como administradora, configure o segredo `ADMIN_EMAIL` no Cloudflare antes de criar a conta:

```bash
wrangler secret put ADMIN_EMAIL
```

Digite o e-mail do administrador quando o Wrangler pedir o valor. O segredo não fica no GitHub.

## Notícias e fontes oficiais

A página inicial lê `news.json` e `library.json`. Os itens cadastrados devem usar fontes oficiais ou páginas públicas confiáveis. Nesta versão foram adicionadas referências para RioSaúde, Prefeitura do Rio, SMS Rio, FGV/TJRJ, FGV/MPRJ, Dataprev e Serpro.

## Cronômetro persistente

O simulado ativo é salvo no navegador em `localStorage`. Ao recarregar a página, a sessão, respostas marcadas, tempo decorrido e estado pausado/ativo são restaurados.
