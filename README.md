# Solicitação de Compras Corporativas (Procurement) — Trabalho 3

PPW2 · Projeto 11 · Leonardo de Chico

Evolução dos trabalhos 1 e 2: os arquivos JSON deram lugar a um **banco relacional (SQLite)** e o
status da requisição agora só muda por uma **máquina de estados**, com **RBAC**, **guardas de
transição**, **alçadas de aprovação configuráveis** e **trilha de auditoria** gravada na mesma
transação ACID.

- **Backend:** NestJS com **CQRS** (`commands/`, `queries/`, `dtos/`, `controllers/` + `domain/` e `infrastructure/`) — ver [CQRS: como o módulo foi dividido](#cqrs-como-o-módulo-foi-dividido)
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
— 37 verificações de RBAC, guardas, alçadas, ajuste, cancelamento, códigos HTTP e do contrato CQRS (cria dados de teste no banco).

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

## CQRS: como o módulo foi dividido

Branch `refactor/cqrs`. O módulo `procurement` foi separado por **intenção de uso**:

- **Command** = muda dados. Tem nome de ação de negócio, valida as regras e grava.
- **Query** = só lê. Não grava, não abre transação e devolve um DTO pronto para a tela.

**Antes:** `RequisicaoService` (cadastro + consultas) e `FluxoAprovacaoService` (transições) misturavam
leitura e escrita, e toda ação devolvia a requisição inteira.
**Agora:** esses dois services foram apagados. Cada intenção virou um par *command + handler* e cada tela
ganhou uma *query + handler* própria. O despacho usa o `CommandBus` e o `QueryBus` do `@nestjs/cqrs`.

```
server/src/modules/procurement/
├── commands/                                   # ESCRITA: 1 contrato + 1 handler por intenção
│   ├── abrir-requisicao.command.ts / .handler.ts           -> id da requisição
│   ├── alterar-dados-requisicao.command.ts / .handler.ts   -> void
│   ├── registrar-cotacao.command.ts / .handler.ts          -> id da cotação
│   ├── remover-cotacao.command.ts / .handler.ts            -> void
│   ├── enviar-para-aprovacao.command.ts / .handler.ts      -> void
│   ├── aprovar-requisicao.command.ts / .handler.ts         -> void
│   ├── rejeitar-requisicao.command.ts / .handler.ts        -> void
│   ├── solicitar-ajuste.command.ts / .handler.ts           -> void
│   ├── cancelar-requisicao.command.ts / .handler.ts        -> void
│   ├── emitir-ordem-compra.command.ts / .handler.ts        -> id da ordem de compra
│   ├── executor-transicao.ts       # passos comuns: autorizar na máquina, UPDATE do status, INSERT no histórico
│   └── index.ts                    # COMMAND_HANDLERS
├── queries/                                    # LEITURA: só SELECT
│   ├── listar-requisicoes-resumo.query.ts / .handler.ts       -> RequisicaoResumoDto[]
│   ├── buscar-requisicao-por-id.query.ts / .handler.ts        -> RequisicaoDetalheDto
│   ├── buscar-requisicao-para-edicao.query.ts / .handler.ts   -> RequisicaoEdicaoDto
│   ├── listar-usuarios.query.ts / .handler.ts                 -> UsuarioOpcaoDto[]
│   ├── listar-alcadas.query.ts / .handler.ts                  -> AlcadaDto[]
│   └── index.ts                    # QUERY_HANDLERS
├── dtos/                                       # modelos de leitura (projeções), um por tela
│   ├── requisicao-read.dto.ts      # resumo (lista), detalhe e formulário de edição
│   ├── usuario-read.dto.ts
│   └── alcada-read.dto.ts
├── controllers/
│   ├── requisicao-commands.controller.ts       # só POST / PUT / DELETE -> CommandBus
│   ├── requisicao-queries.controller.ts        # só GET -> QueryBus
│   └── usuario-atual.ts                        # lê o cabeçalho x-usuario-id
├── domain/                                     # entidade, máquina de estados e guardas (regras iguais)
│   └── ports/requisicao-escrita.repository.ts  # porta usada SÓ pelos commands
├── infrastructure/requisicao-escrita.sqlite.repository.ts
└── procurement.module.ts                       # CqrsModule + handlers
```

### Regras do enunciado e onde estão

| Regra | Como ficou |
| ----- | ---------- |
| Command com nome de intenção | `AprovarRequisicaoCommand`, `EmitirOrdemCompraCommand`, `SolicitarAjusteCommand`... Nenhum `UpdateRequisicaoCommand`. |
| Command valida invariantes e grava | o handler chama `ExecutorTransicao.autorizar()` → `MaquinaEstados` (status, papel, justificativa, guardas) e depois o repositório de escrita, tudo numa transação. |
| Command devolve só `void` ou `id` | `201 { "id": n }` ao abrir requisição, registrar cotação e emitir OC; `204` (sem corpo) nas demais. |
| Query sem efeito colateral | só `SELECT`: não abre transação, não grava histórico, não dispara evento e não lança erro de regra (só `404`). |
| Read models para a tela | campos achatados (`solicitante` é o nome), joins resolvidos (`ordemCompra.fornecedor`), contadores (`totalCotacoes`, `totalAprovacoes`), `codigo` (`REQ-0001`) montado no SQL e `melhorOferta` em cada cotação. |
| Fim dos "God Services" | `requisicao.service.ts`, `fluxo-aprovacao.service.ts` e o controller único foram apagados. O repositório virou `RequisicaoEscritaRepository`, sem nenhuma listagem. |
| Front com contratos separados | `web/src/lib/queries.ts` (só GET + tipos de leitura) e `web/src/lib/commands.ts` (só escrita + tipos de entrada). `lib/requisicoes.ts` foi apagado. Depois de um command a tela chama a query de novo. |

### Decisões

- **A query lê o banco direto (classe `Banco`), sem repositório.** O lado de leitura não tem regra de domínio,
  então cada handler escreve o SQL que a sua tela precisa. A porta de repositório ficou só no lado de escrita,
  que é onde o domínio importa.
- **Os botões (`acoesDisponiveis`) continuam no detalhe.** A query chama `MaquinaEstados.acoesDisponiveis()`,
  uma função pura que só *consulta* a matriz de transições: não lança erro e não grava nada. Quem valida
  de verdade é o command; se o botão estiver desatualizado, o command recusa com 403/409/422.
- **O banco é um só.** É CQRS lógico: os dois lados usam o mesmo SQLite. Não precisamos de banco de leitura
  separado nem de eventos, porque a tela lê logo depois de gravar e o volume é pequeno.

### Diagrama de fluxo: caminho de um Command e de uma Query

Exemplo: o gestor clica em **✔ Aprovar** e a tela se atualiza.

```mermaid
flowchart TB
    subgraph WEB["Next.js"]
        UI["Tela de detalhe<br/>requisicao/[id]/page.tsx"]
        LC["lib/commands.ts<br/>aprovarRequisicao()"]
        LQ["lib/queries.ts<br/>buscarRequisicaoPorId()"]
    end

    subgraph ESCRITA["Lado de escrita - Command"]
        CC["RequisicaoCommandsController<br/>POST /requisicoes/:id/aprovar"]
        CB(["CommandBus"])
        CH["AprovarRequisicaoHandler"]
        EX["ExecutorTransicao<br/>+ MaquinaEstados<br/>(status, papel, guardas)"]
        RW["RequisicaoEscritaRepository"]
    end

    subgraph LEITURA["Lado de leitura - Query"]
        QC["RequisicaoQueriesController<br/>GET /requisicoes/:id"]
        QB(["QueryBus"])
        QH["BuscarRequisicaoPorIdHandler<br/>só SELECT"]
        DTO["RequisicaoDetalheDto"]
    end

    DB[("SQLite<br/>procurement.db")]

    UI -- "1 clique" --> LC
    LC -- "POST" --> CC --> CB --> CH --> EX --> RW
    RW -- "BEGIN / INSERT aprovacao / UPDATE status / INSERT historico / COMMIT" --> DB
    CH -. "204 sem corpo" .-> LC
    LC -- "2 depois do command" --> LQ
    LQ -- "GET" --> QC --> QB --> QH
    QH -- "SELECT com JOINs" --> DB
    QH --> DTO
    DTO -. "200 JSON pronto para a tela" .-> UI
```

**Command (escrita)**

1. A tela chama `aprovarRequisicao(id, justificativa)` em `lib/commands.ts` → `POST /procurement/requisicoes/:id/aprovar`.
2. `RequisicaoCommandsController` lê o usuário do cabeçalho e cria `new AprovarRequisicaoCommand(id, usuarioId, justificativa)`.
3. O `CommandBus` entrega o command ao `AprovarRequisicaoHandler`.
4. O handler chama `ExecutorTransicao.executarTransicao()`: `BEGIN IMMEDIATE` → carrega o agregado → a máquina de estados valida → `INSERT` da aprovação → `UPDATE` do status (lock otimista) → `INSERT` no histórico → `COMMIT`.
5. A resposta é `204` (sem corpo). Se uma regra falhar, é `ROLLBACK` e o filtro de erros devolve 400/401/403/404/409/422.

**Query (leitura)**

1. Logo depois, a tela chama `buscarRequisicaoPorId(id)` em `lib/queries.ts` → `GET /procurement/requisicoes/:id`.
2. `RequisicaoQueriesController` cria `new BuscarRequisicaoPorIdQuery(id, usuarioId)`.
3. O `QueryBus` entrega a query ao `BuscarRequisicaoPorIdHandler`.
4. O handler faz só `SELECT`s com os JOINs já resolvidos e monta o `RequisicaoDetalheDto`.
5. A resposta é `200` com o JSON no formato da tela.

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

Arquivo: [`server/src/modules/procurement/domain/maquina-estados/transicoes.ts`](server/src/modules/procurement/domain/maquina-estados/transicoes.ts)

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
| 200 | query (GET) respondida |
| 201 | command que cria algo: corpo é só `{ "id": n }` |
| 204 | command concluído, sem corpo |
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

Toda ação de fluxo é um command cujo handler chama `ExecutorTransicao.executarTransicao()`, que roda dentro de `Banco.transacao()`:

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

**Queries** (`RequisicaoQueriesController`):

| Método | Rota | Query | Resposta |
| ------ | ---- | ----- | -------- |
| GET | `/procurement/usuarios` | `ListarUsuariosQuery` | `UsuarioOpcaoDto[]` |
| GET | `/procurement/alcadas` | `ListarAlcadasQuery` | `AlcadaDto[]` |
| GET | `/procurement/requisicoes` | `ListarRequisicoesResumoQuery` | `RequisicaoResumoDto[]` (1 query, sem N+1) |
| GET | `/procurement/requisicoes/:id` | `BuscarRequisicaoPorIdQuery` | `RequisicaoDetalheDto` (+ `acoesDisponiveis` e histórico) |
| GET | `/procurement/requisicoes/:id/formulario` | `BuscarRequisicaoParaEdicaoQuery` | `RequisicaoEdicaoDto` |

**Commands** (`RequisicaoCommandsController`):

| Método | Rota | Command | Resposta |
| ------ | ---- | ------- | -------- |
| POST | `/procurement/requisicoes` | `AbrirRequisicaoCommand` | 201 `{ id }` |
| PUT | `/procurement/requisicoes/:id` | `AlterarDadosRequisicaoCommand` (ABERTA/EM_AJUSTE, só o dono) | 204 |
| POST | `/procurement/requisicoes/:id/cotacoes` | `RegistrarCotacaoCommand` | 201 `{ id }` da cotação |
| DELETE | `/procurement/requisicoes/:id/cotacoes/:cotacaoId` | `RemoverCotacaoCommand` | 204 |
| POST | `/procurement/requisicoes/:id/enviar` | `EnviarParaAprovacaoCommand` | 204 |
| POST | `/procurement/requisicoes/:id/aprovar` | `AprovarRequisicaoCommand` (`{ justificativa? }`) | 204 |
| POST | `/procurement/requisicoes/:id/rejeitar` | `RejeitarRequisicaoCommand` (`{ justificativa }`) | 204 |
| POST | `/procurement/requisicoes/:id/solicitar-ajuste` | `SolicitarAjusteCommand` (`{ justificativa }`) | 204 |
| POST | `/procurement/requisicoes/:id/cancelar` | `CancelarRequisicaoCommand` (`{ justificativa }`) | 204 |
| POST | `/procurement/requisicoes/:id/ordem-compra` | `EmitirOrdemCompraCommand` | 201 `{ id }` da OC |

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
    └── modules/procurement/
        ├── commands/                           # escrita: 10 commands + handlers + executor-transicao.ts
        ├── queries/                            # leitura: 5 queries + handlers (só SELECT)
        ├── dtos/                               # modelos de leitura (um por tela)
        ├── controllers/                        # commands.controller (POST/PUT/DELETE) e queries.controller (GET)
        ├── domain/
        │   ├── entity/requisicao.ts            # tipos, valor total, validações
        │   ├── maquina-estados/transicoes.ts   # MATRIZ estado x ação x papel x guardas
        │   ├── maquina-estados/guardas.ts      # uma classe por regra
        │   ├── maquina-estados/maquina-estados.ts
        │   └── ports/requisicao-escrita.repository.ts   # interface do repositório de escrita
        ├── infrastructure/requisicao-escrita.sqlite.repository.ts   # SQL de escrita
        └── procurement.module.ts               # CqrsModule + handlers
web/src/
├── app/                # páginas: lista, nova, detalhe, editar + seletor de usuário
│   ├── diagnostico/    # painel de testes de falha + error.tsx
│   ├── global-error.tsx
│   └── requisicao/[id]/error.tsx
├── lib/
│   ├── api.ts          # fetch com x-usuario-id e formatação
│   ├── queries.ts      # só leitura (GET) + tipos dos DTOs de leitura
│   └── commands.ts     # só escrita (POST/PUT/DELETE) + tipos de entrada
├── instrumentation.ts
└── instrumentation-client.ts
infra/
└── docker-compose.yml  # GlitchTip (postgres, redis, web, worker)
```

## SOLID aplicado

- **SRP:** cada handler cuida de uma intenção (um command) ou de uma tela (uma query); a máquina só decide (não grava); o repositório só faz SQL; cada guarda verifica uma regra.
- **OCP:** nova regra = nova classe `Guarda` adicionada na lista da transição; novo passo do fluxo = nova linha em `TRANSICOES`. A classe `MaquinaEstados` não muda.
- **LSP:** a máquina chama `guarda.verificar(ctx)` em qualquer guarda sem saber qual é; todas são substituíveis pela interface `Guarda`.
- **DIP:** os command handlers dependem da interface `RequisicaoEscritaRepository`, não do SQLite.

## Documentos

- [`AI-LOG.md`](AI-LOG.md) — registro de prompts, respostas e refatorações
- [`docs/ai-decisions.md`](docs/ai-decisions.md) — decisões de modelagem consultadas na IA e a crítica
- [`docs/defesa-oral.md`](docs/defesa-oral.md) — roteiro para a arguição (fluxo, queries e modificações ao vivo)
