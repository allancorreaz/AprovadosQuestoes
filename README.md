# Aprovados Questões

Aprovados Questões é uma plataforma gratuita de estudo para concursos, com foco em questões por banca, cargo, disciplina, assunto, ano e prova. O projeto tem trilhas para PF, ABIN, INCA Radioterapia, saúde no Rio de Janeiro e tecnologia.

A interface foi remodelada para funcionar melhor no celular e no desktop, com menu mobile, filtros pesquisáveis, simulados nomeados, cronômetro persistente, revisão de erros, biblioteca pública de editais/provas e uma área de atualizações baseada em fontes oficiais.

## O que o projeto entrega hoje

- Frontend estático publicado no Cloudflare Workers.
- API em Cloudflare Workers.
- Banco de dados em Cloudflare D1.
- Filtros múltiplos por cargo, prova, banca, disciplina, assunto e ano.
- Dependência entre disciplina e assuntos.
- Simulados, provas e listas nomeadas.
- Histórico local no navegador.
- Cronômetro com pausa e restauração após recarregar a página.
- Cadastro, login e painel administrativo básico.
- Biblioteca aberta de editais, provas e PDFs oficiais.
- Scripts para gerar base, preparar importação no D1, revisar fontes abertas e fazer backup local.

## Arquitetura

```text
frontend estático -> Worker API -> Cloudflare D1
                    -> biblioteca pública de PDFs/editais
```

A base completa não vai no bundle público. O frontend consome filtros e questões pela API do Worker, que consulta o D1.

## Estrutura do projeto

```text
.
├── app.js
├── index.html
├── library.json
├── news.json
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

- `npm run generate:seed`: recria a base local de questões temáticas.
- `npm run build:data`: consolida a base em `data/questions.generated.json` para uso interno.
- `npm run lint:data`: valida o dataset consolidado.
- `npm run generate:d1-seed`: transforma o dataset em SQL para importação no D1.
- `npm run sync:open`: verifica links das fontes abertas cadastradas e grava um relatório em `outputs/open-sources-report.json`.
- `npm run backup:run`: cria um backup ZIP local do projeto em `C:\Projetos\Backups\AprovadosQuestoes`.
- `npm run backup:install`: registra no Windows uma tarefa automática para backup ao iniciar o sistema.
- `npm run build`: gera a pasta `dist/` com os assets públicos.
- `npm run serve`: sobe um servidor local simples para inspeção do frontend estático.

## Fluxo recomendado para atualizar a base

```bash
npm run generate:seed
npm run build:data
npm run lint:data
npm run generate:d1-seed
npm run sync:open
```

## Como publicar na Cloudflare

```bash
npm run build:data
npm run generate:d1-seed
wrangler d1 execute aprovados-questoes --remote --file=db/schema.sql
wrangler d1 execute aprovados-questoes --remote --file=db/seed.sql
npm run build
wrangler deploy
```

## Biblioteca pública de PDFs e editais

O arquivo `library.json` alimenta a vitrine pública do site com materiais abertos, como:

- Edital do INCA Radioterapia 004/2026.
- Página oficial da PF com provas e gabaritos anteriores.
- Edital histórico de Agente da PF.
- Edital recente da PF no Cebraspe.
- Referências públicas de ABIN.

A ideia é exibir apenas materiais públicos e oficiais, sem colocar conteúdo privado ou arquivos sensíveis dentro do repositório.

## Notícias e fontes oficiais

A página inicial lê `news.json`. Os itens devem usar fontes oficiais ou páginas públicas confiáveis. Nesta versão, a lista foi ajustada para priorizar marcos de agosto de 2026 em diante, incluindo INCA 004/2026, Dataprev 2026, FGV Conhecimento, SMS Rio e ITI/CPNU 2.

## Backup automático no Windows

Para instalar o backup automático no boot do Windows:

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
- `news.json`
- `worker/`
- `db/schema.sql`
- `scripts/`
- `README.md`
- `wrangler.toml` sem credenciais secretas
- `data/source-manifest.json`

## O que não deve ir para o GitHub

- `.wrangler/`
- `data/questions.seed.json`
- `data/questions.generated.json`
- `db/seed.sql`
- `.env`
- Tokens, cookies e chaves.
- Backups zipados.
- Materiais privados sem permissão de redistribuição.

## Segurança

- O repositório não deve expor credenciais.
- A base consolidada de questões continua fora do GitHub.
- Os bindings do Cloudflare ficam no `wrangler.toml`, mas sem segredo algum.
- O frontend não leva o dataset inteiro junto no bundle público.
- Senhas são armazenadas com sal e hash PBKDF2.
- Sessões usam cookie `HttpOnly`, `Secure` e `SameSite=Lax`.

## Situação atual da base local

Na geração mais recente, a base consolidada local chegou a:

- 700 questões.
- 20 disciplinas.
- 45 assuntos.
- 10 provas ou trilhas.

## Login, contas e administrador

A aplicação possui uma primeira camada funcional de autenticação no Cloudflare Worker:

- Cadastro com e-mail, nome e senha forte.
- Senha armazenada com sal e hash PBKDF2.
- Sessão por cookie seguro.
- Painel administrativo para listar usuários cadastrados.

Para uma conta nascer como administradora, configure o segredo `ADMIN_EMAIL` no Cloudflare antes de criar a conta:

```bash
wrangler secret put ADMIN_EMAIL
```

Digite o e-mail do administrador quando o Wrangler pedir o valor. O segredo não fica no GitHub.

## Próximos passos naturais

- Favoritos e caderno de erros mais avançado.
- Importador real de novos pacotes JSON em `data/imports/`.
- Ranking por disciplina, banca e assunto.
- Provas em modo tela cheia.
- Atualizador automático de oportunidades oficiais com revisão antes de publicar.