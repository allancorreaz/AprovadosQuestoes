# AprovadosQuestoes

AprovadosQuestoes e uma plataforma de estudo para concursos com foco em pratica de questoes por banca, cargo, disciplina, assunto e ano.

A versao atual foi reestruturada para uma arquitetura mais segura e gratuita, inspirada em plataformas maiores, mas evitando expor toda a base de questoes diretamente no frontend.

## Arquitetura

- Frontend estatico em HTML, CSS e JavaScript
- API em Cloudflare Workers
- Banco em Cloudflare D1
- Hospedagem gratuita na Cloudflare
- Historico local salvo no navegador

## Por que essa arquitetura e melhor

Na primeira versao, as questoes ficavam em arquivos JSON carregados pelo navegador. Isso era simples, mas expunha toda a base para qualquer pessoa baixar.

Agora o fluxo recomendado e:

1. o frontend carrega apenas a interface;
2. os filtros e blocos de questoes sao buscados na API do Worker;
3. a API consulta a base no D1;
4. o bundle publicado nao inclui mais a base completa como arquivo estatico.

Isso nao transforma o projeto em um sistema blindado, mas melhora bastante a exposicao dos dados e deixa o produto mais proximo de uma plataforma real.

## Estrutura do projeto

```text
.
├── app.js
├── index.html
├── styles.css
├── worker/
│   └── index.mjs
├── db/
│   ├── schema.sql
│   └── seed.sql
├── data/
│   ├── imports/
│   ├── questions.seed.json
│   └── questions.generated.json
├── scripts/
│   ├── build-data.mjs
│   ├── generate-d1-seed.mjs
│   ├── generate-seed.mjs
│   ├── lint-data.mjs
│   ├── prepare-static.mjs
│   └── serve.mjs
└── wrangler.toml
```

## Scripts

```bash
npm run generate:seed
npm run build:data
npm run lint:data
npm run generate:d1-seed
npm run build
npm run serve
```

### O que cada script faz

- `npm run generate:seed`: recria a base inicial local.
- `npm run build:data`: consolida a base em `data/questions.generated.json`.
- `npm run lint:data`: valida o dataset.
- `npm run generate:d1-seed`: transforma o dataset em SQL para importar no D1.
- `npm run build`: gera a pasta `dist/` com apenas os assets publicos.
- `npm run serve`: sobe um servidor local simples para testar o frontend estatico.

## Como preparar a base

```bash
npm run generate:seed
npm run build:data
npm run lint:data
npm run generate:d1-seed
```

Isso gera:

- `data/questions.generated.json` para uso interno do pipeline
- `db/seed.sql` para importar no Cloudflare D1

## Como publicar na Cloudflare

### 1. Criar o banco D1

```bash
pnpm dlx wrangler d1 create aprovados-questoes
```

Depois copie o `database_id` retornado e substitua o placeholder em `wrangler.toml`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "aprovados-questoes"
database_id = "REPLACE_WITH_D1_DATABASE_ID"
```

### 2. Aplicar o schema

```bash
pnpm dlx wrangler d1 execute aprovados-questoes --file=db/schema.sql
```

### 3. Importar a base

```bash
pnpm dlx wrangler d1 execute aprovados-questoes --file=db/seed.sql
```

### 4. Gerar o frontend estatico

```bash
npm run build
```

### 5. Fazer login no Wrangler

```bash
pnpm dlx wrangler login
```

### 6. Publicar

```bash
pnpm dlx wrangler deploy
```

## Desenvolvimento local

Para testar o frontend puro:

```bash
npm run serve
```

Depois abra:

```text
http://localhost:4173
```

Observacao: esse servidor local simples nao sobe o Worker nem o D1. Para testar a arquitetura completa, o caminho ideal e usar `wrangler dev` depois de configurar a Cloudflare.

## O que pode ir para o GitHub

Seguro para publicar:

- `app.js`
- `index.html`
- `styles.css`
- `worker/`
- `db/schema.sql`
- `scripts/`
- `README.md`
- `wrangler.toml` sem credenciais reais

## O que nao deve ir para o GitHub

- `.env`
- tokens
- cookies
- chaves de API
- secrets do Cloudflare
- materiais privados sem permissao de redistribuicao
- artefatos temporarios de uso pessoal

## Observacoes sobre seguranca

- O projeto nao tem autenticacao ainda.
- O gabarito ainda e devolvido pela API para permitir correcao no cliente.
- Se voce quiser um nivel ainda mais forte, o proximo passo e mover a correcao para o backend e criar usuarios, progresso por conta e trilhas de estudo.

## Situacao atual

A base atual consolidada usada no pipeline contem mais de 200 questoes e o bundle publico em `dist/` nao leva mais o dataset completo junto.
