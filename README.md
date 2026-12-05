# MoMS — Museum of Malwares and Security

Museu Web interativo sobre a história da **Segurança da Computação** (eixo temático do Projeto Integrador 2026/2 — *Museu Interativo da Computação*), com destaque para os acontecimentos brasileiros.

O visitante percorre cinco períodos históricos em uma narrativa de rolagem (*scrollytelling*). Cada ação dele (abrir uma seção, ver um passo, consultar o glossário) é enviada a uma API própria e gravada no PostgreSQL, formando a base para projetos futuros de Analytics.

## Estrutura do repositório

```
MoMS/
├── backend/      # API REST em Spring Boot 4 (Java 21) + PostgreSQL + Flyway
│   ├── docker-compose.yml   # PostgreSQL containerizado
│   ├── .env.example         # Variáveis do banco para o Docker Compose
│   └── src/
└── frontend/     # App em React Native + Expo Router + TypeScript (web, Android e iOS)
```

## Pré-requisitos

- [Java 21](https://adoptium.net/) (o Maven já vem pelo `./mvnw`)
- [Node.js](https://nodejs.org/) 18+ e npm
- **Um PostgreSQL**, de uma destas duas formas (veja a seção 1):
  - [Docker](https://docs.docker.com/get-docker/), que sobe o banco pronto; ou
  - um PostgreSQL já instalado na máquina.

## Como executar

Suba os três itens abaixo, nesta ordem.

### 1. Banco de dados (PostgreSQL)

> **Importante:** o backend inclui o módulo `spring-boot-docker-compose`. Por padrão, ao iniciar, a API tenta executar sozinha o `docker compose up` do arquivo `backend/docker-compose.yml`. **Se o Docker não estiver em execução, a API não sobe** e falha com `'docker version' failed ... failed to connect to the docker API`. Escolha uma das opções abaixo.

#### Opção A — com Docker

Basta o Docker estar em execução: ao iniciar a API (passo 2), o banco é iniciado automaticamente. Para controlar o banco manualmente:

```bash
cd backend

# (Opcional) personalizar credenciais e porta
cp .env.example .env

docker compose up -d        # sobe o banco em segundo plano
docker compose ps           # verifica o status
docker compose down         # derruba o banco
docker compose down -v      # derruba e APAGA os dados (volume)
```

#### Opção B — sem Docker (PostgreSQL instalado na máquina)

Com o PostgreSQL rodando em `localhost:5432`, crie o usuário e o banco uma única vez:

```bash
sudo -u postgres psql -c "CREATE USER moms_user WITH PASSWORD 'moms_password';" \
                      -c "CREATE DATABASE moms OWNER moms_user;"
```

Depois, inicie a API com a integração automática com o Docker **desligada** (passo 2):

```bash
SPRING_DOCKER_COMPOSE_ENABLED=false ./mvnw spring-boot:run          # Linux / macOS
$env:SPRING_DOCKER_COMPOSE_ENABLED="false"; .\mvnw.cmd spring-boot:run   # Windows (PowerShell)
```

> **Atenção:** se der `autenticação do tipo senha falhou para o usuário "moms_user"`, a API está falando com um PostgreSQL onde esse usuário não existe (ou tem outra senha). Isso acontece quando há um PostgreSQL local ocupando a porta 5432 e o container do Docker não está de pé. Use um dos dois, não os dois ao mesmo tempo, ou troque a porta (`POSTGRES_PORT` no `.env` do Docker e `DB_URL` na API).

Credenciais padrão (a mesma configuração está em `backend/src/main/resources/application.properties`):

| Configuração | Valor           |
|--------------|-----------------|
| Banco        | `moms`          |
| Usuário      | `moms_user`     |
| Senha        | `moms_password` |
| Porta        | `5432`          |

### 2. API (Spring Boot)

Com o banco no ar, na pasta `backend/`:

```bash
./mvnw spring-boot:run        # Linux / macOS
mvnw.cmd spring-boot:run      # Windows
```

(Sem Docker, use o comando da [Opção B](#opção-b--sem-docker-postgresql-instalado-na-máquina).)

A API sobe em `http://localhost:8080`. Ao iniciar, o **Flyway** aplica as migrations de `src/main/resources/db/migration` (`V1` cria a tabela `interactions`, `V2` adiciona `navigation_mode`) e o Hibernate apenas **valida** se as entidades batem com o schema (`ddl-auto=validate`).

Para usar outro banco, sobrescreva por variável de ambiente (valores padrão entre parênteses):

| Variável      | Padrão                                  |
|---------------|-----------------------------------------|
| `DB_URL`      | `jdbc:postgresql://localhost:5432/moms` |
| `DB_USER`     | `moms_user`                             |
| `DB_PASSWORD` | `moms_password`                         |

Exemplo: `DB_URL=jdbc:postgresql://localhost:5433/moms ./mvnw spring-boot:run`.

Origens liberadas no CORS (padrão: `http://localhost:8081`, `http://localhost:19006` e `http://localhost:3000`) podem ser alteradas com a propriedade `app.cors.allowed-origins`.

### 3. App (Expo / React Native)

```bash
cd frontend
cp .env.example .env     # define EXPO_PUBLIC_API_URL
npm install
npx expo start           # depois: w (navegador), a (Android) ou i (iOS)
```

`EXPO_PUBLIC_API_URL` deve apontar para a API conforme onde o app roda:

| Onde o app roda          | Valor                                             |
|--------------------------|---------------------------------------------------|
| Navegador / simulador iOS| `http://localhost:8080`                           |
| Emulador Android         | `http://10.0.2.2:8080`                            |
| Celular físico           | `http://<IP-da-máquina-que-roda-a-API>:8080`      |

Se a variável **não** for definida, o app escolhe sozinho (`frontend/src/services/api.ts`):

1. **Celular com Expo Go** (rede local): usa o IP do computador que roda o `expo start` (o mesmo que o Expo informa no QR code), na porta `8080`. Não funciona com túneis (`exp.direct`, `ngrok`); nesse caso defina a variável.
2. **Navegador**: `http://localhost:8080`.
3. **Emulador Android**: `http://10.0.2.2:8080`.

O celular e o computador precisam estar na mesma rede, e o firewall deve permitir a porta `8080`.

Outros comandos do frontend: `npm run lint` e `npx tsc --noEmit`.

### Testes do backend

```bash
cd backend
./mvnw test
```

## API — endpoints

Prefixo: `/api/v1/interactions`. Corpo e respostas em JSON.

| Método | Rota            | Descrição                                                   |
|--------|-----------------|-------------------------------------------------------------|
| `POST` | `/`             | registra uma interação                                      |
| `GET`  | `/`             | lista interações (paginado, com filtros)                    |
| `GET`  | `/{id}`         | busca uma interação pelo id                                 |
| `GET`  | `/stats`        | resumo **agregado** (totais e rankings) de um período       |

### `POST /api/v1/interactions` — registra uma interação

Corpo da requisição:

| Campo            | Tipo   | Obrigatório | Regra                                                    |
|------------------|--------|-------------|----------------------------------------------------------|
| `sessionId`      | string | sim         | UUID válido                                              |
| `eventType`      | string | sim         | um dos valores de [Tipos de evento](#tipos-de-evento)    |
| `screen`         | string | sim         | até 80 caracteres                                        |
| `phase`          | string | não         | até 80 caracteres                                        |
| `targetId`       | string | não         | até 120 caracteres                                       |
| `navigationMode` | string | não         | `GUIDED` (trilha guiada) ou `FREE` (navegação livre)     |

A data e hora **não** são enviadas pelo cliente: o servidor registra o instante (UTC) em que recebeu o evento.

```bash
curl -X POST http://localhost:8080/api/v1/interactions \
  -H "Content-Type: application/json" \
  -d '{
        "sessionId": "7d8c2b7f-87bb-4f62-a94b-c75d1cb97a25",
        "eventType": "STEP_VIEWED",
        "screen": "era",
        "phase": "story",
        "targetId": "1:1.1",
        "navigationMode": "GUIDED"
      }'
```

Resposta `201 Created` (com o cabeçalho `Location` apontando para `GET /{id}`):

```json
{
  "id": "3b0c1c8e-6c58-4f0c-9f43-0d5f6c1f9a11",
  "sessionId": "7d8c2b7f-87bb-4f62-a94b-c75d1cb97a25",
  "eventType": "STEP_VIEWED",
  "screen": "era",
  "phase": "story",
  "targetId": "1:1.1",
  "navigationMode": "GUIDED",
  "occurredAt": "2026-12-02T17:30:12.481Z"
}
```

### `GET /api/v1/interactions` — consulta as interações

Página de interações, da mais recente para a mais antiga (qualquer `sort` enviado é ignorado). Todos os filtros são opcionais e combináveis:

| Parâmetro        | Tipo               | Descrição                                            |
|------------------|--------------------|------------------------------------------------------|
| `sessionId`      | UUID               | interações de uma sessão                             |
| `eventType`      | enum               | um tipo de evento                                    |
| `navigationMode` | enum               | `GUIDED` ou `FREE`                                   |
| `screen`         | string             | tela exata                                           |
| `phase`          | string             | fase exata                                           |
| `from`           | ISO-8601 date-time | a partir de (inclusive), ex.: `2026-12-01T00:00:00Z` |
| `to`             | ISO-8601 date-time | até (inclusive)                                      |
| `page`           | inteiro            | página, começando em 0 (padrão 0)                    |
| `size`           | inteiro            | itens por página (padrão 20, **máximo 100**)         |

### `GET /api/v1/interactions/stats` — resumo agregado

Pensado para **não** devolver milhares de linhas: só totais e rankings limitados.

| Parâmetro | Tipo               | Descrição                                                                 |
|-----------|--------------------|---------------------------------------------------------------------------|
| `from`    | ISO-8601 date-time | início do período (padrão: 7 dias antes de `to`)                          |
| `to`      | ISO-8601 date-time | fim do período (padrão: agora)                                            |
| `top`     | inteiro            | tamanho dos rankings de passos e termos (padrão 10, de 1 a 20)            |

O período máximo é de 366 dias. Exemplo de resposta:

```json
{
  "from": "2026-11-25T23:28:44Z",
  "to": "2026-12-02T23:28:44Z",
  "totalEvents": 7,
  "distinctSessions": 2,
  "eventsByType": {"TRAIL_STARTED": 0, "SECTION_OPENED": 2, "STEP_VIEWED": 3, "GLOSSARY_OPENED": 1, "TRAIL_COMPLETED": 1},
  "sessionsByNavigationMode": {"GUIDED": 1, "FREE": 1, "UNSPECIFIED": 1},
  "sectionsOpened":   [{"key": "1", "count": 1}, {"key": "2", "count": 1}],
  "topSteps":         [{"key": "1:1.1", "count": 2}, {"key": "1:1.2", "count": 1}],
  "topGlossaryTerms": [{"key": "1:bombe", "count": 1}]
}
```

`sessionsByNavigationMode` conta quantas sessões distintas (visitas) utilizaram cada modo de navegação. `UNSPECIFIED` reúne visitas anteriores à coluna `navigation_mode`. `sectionsOpened` traz no máximo 5 itens.

### Códigos de status

| Status | Quando                                                                                              |
|--------|-----------------------------------------------------------------------------------------------------|
| `200`  | consulta realizada                                                                                  |
| `201`  | interação registrada                                                                                |
| `400`  | campo inválido, JSON malformado, parâmetro com formato inválido, `from` > `to`, `size` > 100, `top` fora de 1–20, período > 366 dias |
| `404`  | interação ou rota inexistente                                                                       |
| `405`  | método HTTP não permitido                                                                           |
| `415`  | `Content-Type` diferente de `application/json`                                                      |
| `500`  | erro inesperado no servidor                                                                         |
| `503`  | banco de dados indisponível                                                                         |

Todos os erros seguem o mesmo formato. **Erros 5xx nunca expõem stack trace, SQL ou nomes de classes**: a resposta traz uma mensagem fixa, e os detalhes ficam apenas no log do servidor.

```json
{
  "timestamp": "2026-12-02T17:30:12.481Z",
  "status": 400,
  "error": "Bad Request",
  "message": "A requisição contém campos inválidos",
  "path": "/api/v1/interactions",
  "fieldErrors": [
    { "field": "sessionId", "message": "sessionId deve ser um UUID válido" }
  ]
}
```

## Modelo de dados das interações

Tabela `interactions` (criada pela migration `V1__create_interactions.sql`):

| Coluna        | Tipo           | Nulo | Descrição                                                         |
|---------------|----------------|------|-------------------------------------------------------------------|
| `id`          | `UUID`         | não  | chave primária, gerada pelo servidor                              |
| `occurred_at` | `TIMESTAMPTZ`  | não  | data e hora do evento, definida pelo servidor                     |
| `event_type`  | `VARCHAR(40)`  | não  | tipo do evento (restrito por `CHECK`)                             |
| `screen`      | `VARCHAR(80)`  | não  | tela onde ocorreu (`home`, `era`)                                 |
| `phase`       | `VARCHAR(80)`  | sim  | momento dentro da tela (`intro`, `story`, `glossary`, `footer`); nulo quando não se aplica |
| `session_id`  | `UUID`         | não  | identifica a visita; o app gera um novo a cada abertura           |
| `target_id`   | `VARCHAR(120)` | sim  | alvo da ação (seção, passo ou termo do glossário)                 |
| `navigation_mode` | `VARCHAR(20)` | sim | `GUIDED` ou `FREE` (restrito por `CHECK`); nulo em eventos antigos |

Índices, pensados para as consultas de Analytics: `(session_id, occurred_at)`, `(event_type, occurred_at)` e `(screen, phase)`.

Os registros são imutáveis: a API só cria e consulta, nunca altera ou apaga.

### Tipos de evento

Revisitas contam: voltar a um passo ou reabrir um termo gera um novo evento.

| `eventType`       | Quando é enviado                                                        | `screen` / `phase`  | `targetId`                 |
|-------------------|-------------------------------------------------------------------------|---------------------|----------------------------|
| `TRAIL_STARTED`   | visitante toca em "Iniciar Trilha Guiada"                               | `home` / `intro`    | `guided-trail`             |
| `SECTION_OPENED`  | uma seção (era) é aberta                                                | `era` / —           | id da seção (`1` a `5`)    |
| `STEP_VIEWED`     | um passo da narrativa entra em foco (a cada visita)                     | `era` / `story`     | `<seção>:<passo>`          |
| `GLOSSARY_OPENED` | um termo é aberto: toque/teclado na hora; mouse após **300 ms** de hover | `era` / `glossary`  | `<seção>:<termo>`          |
| `TRAIL_COMPLETED` | visitante chega ao rodapé da última seção **na trilha guiada**          | `era` / `footer`    | id da seção                |

`navigationMode` acompanha todos os eventos de `era`: `GUIDED` quando a seção foi aberta pela trilha guiada e `FREE` quando foi escolhida na lista. Uma seção aberta direto (modo livre) nunca gera `TRAIL_COMPLETED`.

## Como o app registra e exibe os dados

- **Envio tolerante a falhas** (`frontend/src/services/interaction-tracker.ts`): os eventos entram numa fila em memória (até 200) e são enviados em segundo plano, com timeout de 5 s. Em falha de rede ou 5xx o app tenta de novo com espera crescente (1 s, 2 s, 4 s... até 30 s) e reenvia ao voltar para o primeiro plano. Erros 4xx descartam o evento. Quando a API não responde, um aviso em forma de *toast* aparece na parte de baixo da tela já na primeira falha; ele some sozinho em 6 s, pode ser dispensado tocando no `X` ou arrastando, e só volta se a conexão for restabelecida e cair de novo. A navegação nunca é bloqueada.
- **Tela de estatísticas** (`/stats`, link na home): consome `GET /interactions/stats` com seletor de período (24 h, 7 dias, 30 dias) e estados de carregamento, erro (com "Tentar de novo") e vazio. Mostra totais, eventos por tipo, sessões por modo de navegação e os rankings de seções, trechos e termos do glossário.
- **Imagens**: indicador de carregamento e aviso "Imagem indisponível" se o download falhar.

## Conteúdo do museu

Eixo **Segurança da Computação**, nos cinco períodos do Projeto Integrador. Cada seção traz textos, imagens, glossário contextual, destaque dos marcos brasileiros e a lista de fontes de pesquisa.

| Seção | Período         | Título                                |
|-------|-----------------|---------------------------------------|
| 1     | Antes de 1950   | Primórdios da Computação              |
| 2     | 1950 – 1970     | Fundação da Computação Moderna        |
| 3     | 1970 – 1990     | Expansão da Computação                |
| 4     | 1990 – 2010     | Internet e Conectividade              |
| 5     | 2010 – presente | Era Digital e Inteligência Artificial |

O conteúdo fica em `frontend/src/data/museum-section.ts` e o glossário em `frontend/src/data/glossary.ts`. A interface se adapta a smartphone, tablet e computador, respeita a preferência de movimento reduzido do sistema e tem rótulos de acessibilidade nos controles e textos alternativos nas imagens.

## Stack

| Camada | Tecnologias                                                          |
|--------|----------------------------------------------------------------------|
| App    | React Native, Expo, Expo Router, TypeScript, Reanimated              |
| API    | Spring Boot 4, Spring Web MVC, Spring Data JPA, Bean Validation, Lombok |
| Banco  | PostgreSQL 17 (Docker) com migrations Flyway                         |
| Testes | JUnit 5, Mockito, Spring MockMvc                                     |

## Testes

```bash
cd backend && ./mvnw test        # testes unitários (JUnit 5 + Mockito + MockMvc)
cd frontend && npx tsc --noEmit && npm run lint
```

Cobertura do backend: registro e normalização de campos, regras de busca (período, tamanho de página, ordenação), estatísticas agregadas (período padrão, limites, preenchimento de tipos sem ocorrência) e o formato das respostas de erro (400, 404, 405, 415, 500 e 503, inclusive garantindo que nenhum detalhe interno vaze).

## Notas de desenvolvimento

- O schema é versionado pelo Flyway. Novas alterações de tabela entram como novas migrations (`V3__...sql`); nunca edite uma migration já aplicada.
- `spring.jpa.hibernate.ddl-auto=validate`: o Hibernate só confere o schema, quem altera o banco é o Flyway.
- Ao rodar `npx expo start`, o Expo regenera os tipos das rotas (`.expo/types`); se o `tsc` reclamar de uma rota nova, é só iniciar o Expo uma vez.
- As credenciais padrão em `application.properties` servem apenas para desenvolvimento local.
