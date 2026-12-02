# Mão Amiga App (MoMS)

Monorepo do aplicativo **Mão Amiga**, composto por um app mobile e uma API REST com banco de dados PostgreSQL.

## Estrutura do projeto

```
MoMS/
├── backend/      # API REST em Spring Boot 4 (Java 21) + PostgreSQL
│   ├── docker-compose.yml   # Banco de dados PostgreSQL containerizado
│   ├── .env.example         # Modelo de variáveis de ambiente do banco
│   └── src/
└── frontend/     # App mobile em React Native + Expo (TypeScript)
```

## Pré-requisitos

- [Docker](https://docs.docker.com/get-docker/) (para o banco de dados)
- [Java 21](https://adoptium.net/) e Maven (ou usar o `./mvnw` incluso)
- [Node.js](https://nodejs.org/) 18+ e npm

## Como executar

### 1. Banco de dados (PostgreSQL)

A partir da pasta `backend/`:

```bash
cd backend

# (Opcional) crie um arquivo .env a partir do modelo para customizar credenciais
cp .env.example .env

# Subir o PostgreSQL em segundo plano
docker compose up -d

# Verificar o status do banco
docker compose ps

# Derrubar o banco
docker compose down

# Derrubar e APAGAR todos os dados (volume)
docker compose down -v
```

O banco sobe em `localhost:5432` com as credenciais padrão:

| Configuração | Valor padrão     |
|--------------|------------------|
| Banco        | `moms`           |
| Usuário      | `moms_user`      |
| Senha        | `moms_password`  |
| Porta        | `5432`           |

> Os valores podem ser alterados no arquivo `backend/.env` (que não é versionado).

### 2. Backend (Spring Boot)

Com o banco em execução, ainda na pasta `backend/`:

```bash
# Linux / macOS
./mvnw spring-boot:run

# Windows
mvnw.cmd spring-boot:run
```

A API ficará disponível em `http://localhost:8080`. A conexão com o banco já está configurada em `src/main/resources/application.properties` e aponta para o PostgreSQL do Docker.

### 3. Frontend (Expo / React Native)

```bash
cd frontend

# Instalar dependências
npm install

# Iniciar o app
npx expo start
```

No terminal do Expo é possível abrir o app em um emulador Android, simulador iOS ou no Expo Go (celular físico).

## Stack

| Camada    | Tecnologias                                   |
|-----------|-----------------------------------------------|
| Mobile    | React Native, Expo Router, TypeScript         |
| Backend   | Spring Boot 4, Spring Data JPA, Lombok        |
| Banco     | PostgreSQL 17 (Docker)                        |
| Build     | Maven (backend) / npm + EAS (frontend)        |

## Notas de desenvolvimento

- `spring.jpa.hibernate.ddl-auto=update` cria/atualiza as tabelas automaticamente em desenvolvimento. Para produção, trocar para `validate` e gerenciar o schema com migrations (Flyway/Liquibase).
- Credenciais do banco em `application.properties` são apenas para desenvolvimento local. Em produção, use variáveis de ambiente ou um gerenciador de segredos.
