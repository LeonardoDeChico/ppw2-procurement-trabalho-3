# Solicitação de Compras Corporativas (Procurement) — Trabalho 3

PPW2 · Projeto 11 · Leonardo de Chico

Evolução dos trabalhos 1 e 2: os arquivos JSON deram lugar a um **banco relacional (SQLite)** e o
status da requisição agora só muda por uma **máquina de estados**, com **RBAC**, **guardas de
transição**, **alçadas de aprovação configuráveis** e **trilha de auditoria** gravada na mesma
transação ACID.

- **Backend:** NestJS (camadas domain / application / infrastructure / presentation)
- **Frontend:** Next.js (React)
- **Banco:** SQLite pelo módulo nativo `node:sqlite` do Node (nenhuma instalação extra)

---

## Como rodar

> Requisito: **Node.js 22.13 ou superior** (testado no Node 24). O SQLite já vem dentro do Node.

### 1. Backend (porta 8000)

```bash
cd server
npm install
npm run start:dev
```

Na primeira subida é criado `server/data/procurement.db` a partir de `server/database/schema.sql`
(tabelas, constraints, triggers e dados iniciais). **Todas as queries aparecem no terminal com o prefixo `[SQL]`.**

Para apagar o banco e começar do zero: `npm run db:reset` (e suba o servidor de novo).

Teste de ponta a ponta da API (com o backend rodando, em outro terminal): `npm run test:api`
— 34 verificações de RBAC, guardas, alçadas, ajuste, cancelamento e códigos HTTP (cria dados de teste no banco).

### 2. Frontend (porta 3000)

```bash
cd web
npm install
npm run dev
```

Acesse **http://localhost:3000**. No topo há o seletor **Usuário** (login simulado): troque de usuário
para fazer cada papel do fluxo.

| id | Usuário | Papel |
| -- | ------- | ----- |
| 1 | Ana Souza | SOLICITANTE |
| 2 | Bruno Lima | COMPRADOR |
| 3 | Carla Mendes | GESTOR |
| 4 | Diego Rocha | GESTOR |
| 5 | Elisa Prado | DIRETOR |

---

## Resiliência e monitoramento de erros (GlitchTip)

O frontend manda as exceções para um **GlitchTip** rodando em Docker. O GlitchTip usa o mesmo protocolo
do Sentry, então a integração é feita com o SDK oficial `@sentry/nextjs`.

### Portas

| Serviço | Porta no host |
| ------- | ------------- |
| Frontend Next.js | 3000 |
| Backend NestJS | 8000 |
| GlitchTip (web) | **8001** |
| PostgreSQL / Redis do GlitchTip | nenhuma (só rede interna do compose) |

O GlitchTip ficou na **8001** porque a 8000 já é da API. O Postgres e o Redis não publicam porta,
para não conflitar com instalações locais.

### 1. Subir o GlitchTip (WSL 2 / Linux)

Requisito: Docker Engine com o plugin `docker compose` (ou Docker Desktop com integração WSL ligada).

No terminal do WSL, dentro da pasta do repositório:

```bash
cd infra

# chave secreta do Django (opcional, mas recomendado)
echo "GLITCHTIP_SECRET_KEY=$(openssl rand -hex 32)" > .env

docker compose pull
docker compose up -d

# migração inicial do banco (o web também roda as migrações ao subir; este comando garante e mostra o resultado)
docker compose exec web ./manage.py migrate

docker compose ps
```

O arquivo [`infra/docker-compose.yml`](infra/docker-compose.yml) sobe 4 serviços:

| Serviço | Imagem | Função |
| ------- | ------ | ------ |
| `postgres` | `postgres:17-alpine` | banco do GlitchTip (eventos, projetos, usuários) |
| `redis` | `redis:7-alpine` | fila e cache |
| `web` | `glitchtip/glitchtip:6` | painel + API que recebe os eventos |
| `worker` | `glitchtip/glitchtip:6` | processa a fila de eventos em segundo plano |

Comandos úteis:

```bash
docker compose logs -f web worker   # acompanhar a chegada dos eventos
docker compose down                 # parar (mantém os dados)
docker compose down -v              # parar e apagar os volumes (começa do zero)
```

### 2. Criar o projeto no GlitchTip

1. Acesse **http://localhost:8001** e clique em **Register** para criar a conta de administrador.
2. Crie uma **organização** (ex.: `ppw2`).
3. Crie um **projeto** com a plataforma **JavaScript → Next.js** (ex.: `procurement-web`).
4. Em **Settings → Projects → procurement-web → Client Keys (DSN)** copie a DSN, no formato
   `http://<chave_publica>@localhost:8001/<id_do_projeto>`.

### 3. Configurar o Next.js

```bash
cd web
cp .env.example .env.local
```

Edite o `web/.env.local` e cole a DSN nas duas variáveis:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SENTRY_DSN=http://<chave_publica>@localhost:8001/1
SENTRY_DSN=http://<chave_publica>@localhost:8001/1
```

Depois é só rodar normalmente (`npm install` e `npm run dev`). O ambiente enviado ao GlitchTip
vem do `NODE_ENV`: **development** com `npm run dev` e **production** com `npm run build && npm start`.

> No Windows, se o Next roda fora do WSL, `localhost:8001` funciona do mesmo jeito: o WSL 2 encaminha a porta.

### Arquivos da integração

| Arquivo | O que faz |
| ------- | --------- |
| `web/src/instrumentation-client.ts` | `Sentry.init` no navegador |
| `web/sentry.server.config.ts` | `Sentry.init` no runtime Node (Server Components / Server Actions) |
| `web/sentry.edge.config.ts` | `Sentry.init` no runtime Edge |
| `web/src/instrumentation.ts` | carrega a config certa de cada runtime e exporta `onRequestError` |
| `web/next.config.ts` | `withSentryConfig` (upload de source maps desligado, não precisa de token) |
| `web/src/app/requisicao/[id]/error.tsx` | error boundary da tela de detalhe da requisição |
| `web/src/app/diagnostico/error.tsx` | error boundary do painel de testes |
| `web/src/app/global-error.tsx` | falhas no layout raiz (tem `<html>` e `<body>` próprios) |

Todos os eventos saem com as tags `aplicacao=procurement-web`, `camada` (navegador / servidor / edge),
`boundary` (qual error boundary capturou) e, quando existe, o `digest` do erro de servidor em *extra*.

### Error boundaries

- **`requisicao/[id]/error.tsx`** — se a API cair enquanto a requisição é carregada, a tela mostra que as
  cotações e o histórico de aprovação não puderam ser carregados e que nenhuma ação do fluxo foi executada.
  O botão **Tentar carregar de novo** chama `reset()`. Para ver: com o front rodando, pare o backend e abra
  `http://localhost:3000/requisicao/1`. Erros de regra (404, 403) continuam aparecendo dentro da própria tela.
- **`diagnostico/error.tsx`** — trata os cenários do painel. O botão faz `router.refresh()` + `reset()` dentro de
  uma transição, para que um Server Component que falhou seja buscado de novo no servidor.
- **`global-error.tsx`** — substitui o layout inteiro quando o próprio `app/layout.tsx` quebra; envia o evento com
  nível `fatal`.

### Painel de testes — http://localhost:3000/diagnostico

| # | Cenário | Onde quebra | Quem trata |
| - | ------- | ----------- | ---------- |
| 1 | **Registrar cotação (forçar erro)** — `throw new Error("Falha ao processar formulário no client")` | renderização de Client Component | `diagnostico/error.tsx` → `reset()` volta o formulário |
| 2 | **Abrir fornecedores homologados** — consulta ao banco com timeout | Server Component assíncrono (`/diagnostico/servidor`), antes de renderizar | `diagnostico/error.tsx` + `onRequestError` no servidor |
| 3 | **Emitir Ordem de Compra (forçar erro)** — conexão com o banco recusada | Server Action (`diagnostico/acoes.ts`) | `diagnostico/error.tsx` + `onRequestError` no servidor |
| 4 | **Derrubar o layout raiz** | componente dentro do `app/layout.tsx` | `global-error.tsx` |

Observações:

- Em `npm run dev` o Next abre o overlay de erro por cima da página. Feche com **Esc** para ver o `error.tsx`.
  O `global-error.tsx` só aparece por inteiro em produção (`npm run build && npm start`).
- Em produção o Next esconde a mensagem dos erros de servidor no navegador e mostra só o `digest`. A mensagem
  completa e o stack trace ficam no evento do GlitchTip.
- Os erros de servidor (cenários 2 e 3) geram dois eventos: um do servidor (`camada=servidor`, com o stack trace
  do Node) e um do navegador (`camada=navegador`, enviado pelo `error.tsx`).

### Evidências

Os prints ficam em [`docs/evidencias/`](docs/evidencias/). Eles ainda não foram gerados: o computador do
laboratório não permite instalar o Docker. O motivo e a lista dos prints previstos estão no README dessa pasta.

---

## Regras de negócio

### Alçadas de aprovação (tabela `alcadas`)

O valor da compra é **melhor cotação × quantidade**. A alçada usada é a faixa de **maior
`valor_minimo` que seja ≤ valor**. Nenhum id de usuário fica fixo no código: as regras usam
**papéis** e a tabela de alçadas.

| Faixa | Aprovações | Solicitante pode aprovar a própria compra? |
| ----- | ---------- | ------------------------------------------ |
| a partir de R$ 0,00 | 1 | sim |
| a partir de R$ 1.000,00 | 1 | **não** (teto do solicitante) |
| a partir de R$ 5.000,01 | **2 gestores diferentes** | não |

Para mudar uma regra basta alterar a tabela (ex.: `UPDATE alcadas SET valor_minimo = 10000.01 WHERE id = 3;`)
ou o `INSERT` no fim do `schema.sql` + `npm run db:reset`.

### Matriz de transições (RBAC + guardas)

Arquivo: [`server/src/module/procurement/domain/maquina-estados/transicoes.ts`](server/src/module/procurement/domain/maquina-estados/transicoes.ts)

| Ação | De | Para | Papéis | Guardas / regras |
| ---- | -- | ---- | ------ | ---------------- |
| `editar` | ABERTA, EM_AJUSTE | (mantém) | SOLICITANTE, GESTOR, DIRETOR | só o dono da requisição |
| `registrarCotacao` | ABERTA, EM_AJUSTE | (mantém) | COMPRADOR | máx. 3 cotações; fornecedor único (UNIQUE no banco) |
| `removerCotacao` | ABERTA, EM_AJUSTE | (mantém) | COMPRADOR | — |
| `enviarParaAprovacao` | ABERTA, EM_AJUSTE | AGUARDANDO_APROVACAO | COMPRADOR | exige 3 cotações; exige alçada |
| `aprovar` | AGUARDANDO_APROVACAO | APROVADA **ou** continua aguardando | GESTOR, DIRETOR | teto do solicitante; aprovador diferente dos anteriores |
| `rejeitar` | AGUARDANDO_APROVACAO | REJEITADA | GESTOR, DIRETOR | justificativa obrigatória |
| `solicitarAjuste` | AGUARDANDO_APROVACAO | EM_AJUSTE | GESTOR, DIRETOR | justificativa; invalida as aprovações da rodada |
| `emitirOrdemCompra` | APROVADA | ORDENADA | COMPRADOR | usa a cotação de menor valor |
| `cancelar` | ABERTA, EM_AJUSTE, AGUARDANDO_APROVACAO, APROVADA | CANCELADA | SOLICITANTE (só a própria), GESTOR, DIRETOR | justificativa; invalida aprovações |

### Diagrama de estados

```mermaid
stateDiagram-v2
    [*] --> ABERTA : criar
    ABERTA --> AGUARDANDO_APROVACAO : enviarParaAprovacao (3 cotações)
    EM_AJUSTE --> AGUARDANDO_APROVACAO : enviarParaAprovacao
    AGUARDANDO_APROVACAO --> AGUARDANDO_APROVACAO : aprovar (parcial, falta aprovador)
    AGUARDANDO_APROVACAO --> APROVADA : aprovar (atingiu a alçada)
    AGUARDANDO_APROVACAO --> REJEITADA : rejeitar
    AGUARDANDO_APROVACAO --> EM_AJUSTE : solicitarAjuste
    APROVADA --> ORDENADA : emitirOrdemCompra
    ABERTA --> CANCELADA : cancelar
    EM_AJUSTE --> CANCELADA : cancelar
    AGUARDANDO_APROVACAO --> CANCELADA : cancelar
    APROVADA --> CANCELADA : cancelar
    REJEITADA --> [*]
    ORDENADA --> [*]
    CANCELADA --> [*]
```

### Códigos HTTP

| Código | Quando |
| ------ | ------ |
| 400 | dado inválido (campo vazio, número ≤ 0, justificativa faltando) |
| 401 | cabeçalho `x-usuario-id` ausente ou usuário inexistente |
| 403 | papel sem permissão (RBAC) / teto do solicitante / não é o dono |
| 404 | requisição não encontrada |
| 409 | ação não permitida no status atual, fornecedor repetido, alteração concorrente |
| 422 | guarda de negócio bloqueou (faltam cotações, limite de cotações, aprovador repetido) |

---

## Modelo de dados (DER)

```mermaid
erDiagram
    usuarios ||--o{ requisicoes : "solicita"
    usuarios ||--o{ aprovacoes : "aprova"
    usuarios ||--o{ historico_status : "é autor"
    requisicoes ||--o{ cotacoes : "possui"
    requisicoes ||--o{ aprovacoes : "recebe"
    requisicoes ||--o| ordens_compra : "gera"
    cotacoes ||--o| ordens_compra : "escolhida em"
    requisicoes ||--o{ historico_status : "registra"

    usuarios {
        INTEGER id PK
        TEXT nome
        TEXT papel "CHECK SOLICITANTE|COMPRADOR|GESTOR|DIRETOR"
    }
    alcadas {
        INTEGER id PK
        REAL valor_minimo "UNIQUE"
        INTEGER aprovacoes_necessarias
        INTEGER solicitante_pode_aprovar "0|1"
    }
    requisicoes {
        INTEGER id PK
        TEXT titulo
        TEXT item
        INTEGER quantidade "CHECK > 0"
        TEXT centro_custo
        TEXT prioridade "CHECK"
        TEXT justificativa
        TEXT status "CHECK (7 estados)"
        INTEGER solicitante_id FK
        TEXT criada_em
        TEXT atualizada_em
    }
    cotacoes {
        INTEGER id PK
        INTEGER requisicao_id FK
        TEXT fornecedor "UNIQUE(requisicao_id, fornecedor)"
        REAL valor_unitario "CHECK > 0"
        INTEGER prazo_dias "CHECK >= 1"
        TEXT observacao
        TEXT registrada_em
    }
    aprovacoes {
        INTEGER id PK
        INTEGER requisicao_id FK
        INTEGER aprovador_id FK
        TEXT justificativa
        INTEGER ativa "UNIQUE(requisicao_id, aprovador_id) WHERE ativa = 1"
        TEXT aprovada_em
    }
    ordens_compra {
        INTEGER id PK
        TEXT numero "UNIQUE"
        INTEGER requisicao_id FK "UNIQUE"
        INTEGER cotacao_id FK
        REAL valor_total
        TEXT emitida_em
    }
    historico_status {
        INTEGER id PK
        INTEGER requisicao_id FK
        TEXT estado_anterior
        TEXT novo_estado
        TEXT acao
        INTEGER autor_id FK
        TEXT justificativa
        TEXT criado_em
    }
```

- **Normalização:** usuário, cotação, aprovação, ordem e histórico ficam em tabelas próprias ligadas
  por chave estrangeira (nada de listas dentro de uma coluna, como era no JSON). `alcadas` é tabela de
  configuração independente.
- **Integridade:** `PRAGMA foreign_keys = ON`, `CHECK` em status/papel/prioridade/valores, `UNIQUE`
  em fornecedor por requisição, número da OC e uma OC por requisição; índice único parcial impede o
  mesmo gestor aprovar duas vezes a mesma rodada.
- **Auditoria imutável:** triggers `historico_sem_update` e `historico_sem_delete` bloqueiam qualquer
  alteração no `historico_status`.

---

## Transação ACID de uma transição

Toda ação de fluxo roda em `FluxoAprovacaoService.executar()` dentro de `Banco.transacao()`:

```
BEGIN IMMEDIATE                       -- lock de escrita
SELECT ... FROM requisicoes JOIN usuarios ...      (lê requisição)
SELECT ... FROM cotacoes / aprovacoes / ordens_compra
SELECT ... FROM usuarios WHERE id = ?              (quem está agindo)
SELECT * FROM alcadas WHERE valor_minimo <= ? ORDER BY valor_minimo DESC LIMIT 1
   -> MaquinaEstados.transicionar() valida status, papel, justificativa e guardas
INSERT INTO aprovacoes / ordens_compra ...         (efeito da ação, se houver)
UPDATE requisicoes SET status = ? WHERE id = ? AND status = ?   (lock otimista)
INSERT INTO historico_status (...)                 (auditoria)
COMMIT                                -- ou ROLLBACK se qualquer passo falhar
```

---

## Endpoints

Todas as rotas que alteram dados exigem o cabeçalho `x-usuario-id`.

| Método | Rota | Ação |
| ------ | ---- | ---- |
| GET | `/procurement/usuarios` | lista usuários |
| GET | `/procurement/alcadas` | lista alçadas |
| GET | `/procurement/requisicoes` | lista requisições (1 query, sem N+1) |
| GET | `/procurement/requisicoes/:id` | detalhe + `acoesDisponiveis` + histórico |
| POST | `/procurement/requisicoes` | abre requisição |
| PUT | `/procurement/requisicoes/:id` | altera dados (ABERTA/EM_AJUSTE, só o dono) |
| POST | `/procurement/requisicoes/:id/cotacoes` | registra cotação |
| DELETE | `/procurement/requisicoes/:id/cotacoes/:cotacaoId` | remove cotação |
| POST | `/procurement/requisicoes/:id/enviar` | envia para aprovação |
| POST | `/procurement/requisicoes/:id/aprovar` | aprova (`{ justificativa? }`) |
| POST | `/procurement/requisicoes/:id/rejeitar` | rejeita (`{ justificativa }`) |
| POST | `/procurement/requisicoes/:id/solicitar-ajuste` | devolve para ajuste (`{ justificativa }`) |
| POST | `/procurement/requisicoes/:id/cancelar` | cancela (`{ justificativa }`) |
| POST | `/procurement/requisicoes/:id/ordem-compra` | emite a ordem de compra |

Não existe rota para "mudar o status" diretamente: o status só muda pelas ações acima.

---

## Estrutura de pastas

```
server/
├── database/schema.sql                 # tabelas, constraints, triggers e dados iniciais
└── src/
    ├── main.ts                         # sobe o Nest, CORS e filtro de erros
    ├── shared/
    │   ├── domain/erros.ts             # tipos de erro -> códigos HTTP
    │   ├── domain/value.objects/       # Dinheiro, Quantidade, Prioridade, Texto
    │   ├── infrastructure/database/banco.ts   # conexão SQLite, log [SQL], transação
    │   └── presentation/erro-http.filter.ts   # traduz erro -> HTTP
    └── module/procurement/
        ├── domain/
        │   ├── entity/requisicao.ts            # tipos, valor total, validações
        │   ├── maquina-estados/transicoes.ts   # MATRIZ estado x ação x papel x guardas
        │   ├── maquina-estados/guardas.ts      # uma classe por regra
        │   ├── maquina-estados/maquina-estados.ts
        │   └── ports/requisicao.repository.ts  # interface do repositório
        ├── application/
        │   ├── requisicao.service.ts           # cadastro e consultas
        │   └── fluxo-aprovacao.service.ts      # transições de status + auditoria
        ├── infrastructure/requisicao.sqlite.repository.ts   # SQL
        └── presentation/requisicao.controller.ts            # rotas REST
web/src/
├── app/                # páginas: lista, nova, detalhe, editar + seletor de usuário
│   ├── diagnostico/    # painel de testes de falha + error.tsx
│   ├── global-error.tsx
│   └── requisicao/[id]/error.tsx
├── lib/                # tipos e chamadas à API
├── instrumentation.ts
└── instrumentation-client.ts
infra/
└── docker-compose.yml  # GlitchTip (postgres, redis, web, worker)
```

## SOLID aplicado

- **SRP:** a máquina só decide (não grava); o repositório só faz SQL; o service orquestra; cada guarda verifica uma regra.
- **OCP:** nova regra = nova classe `Guarda` adicionada na lista da transição; novo passo do fluxo = nova linha em `TRANSICOES`. A classe `MaquinaEstados` não muda.
- **LSP:** a máquina chama `guarda.verificar(ctx)` em qualquer guarda sem saber qual é; todas são substituíveis pela interface `Guarda`.
- **DIP:** services dependem da interface `RequisicaoRepository`, não do SQLite.

## Documentos

- [`AI-LOG.md`](AI-LOG.md) — registro de prompts, respostas e refatorações
- [`docs/ai-decisions.md`](docs/ai-decisions.md) — decisões de modelagem consultadas na IA e a crítica
- [`docs/defesa-oral.md`](docs/defesa-oral.md) — roteiro para a arguição (fluxo, queries e modificações ao vivo)
