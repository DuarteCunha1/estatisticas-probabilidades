# Estatísticas e Probabilidades

Este projeto é uma aplicação web Full-Stack desenvolvida para a disciplina de Laboratório de Engenharia de Software (LES), com o objetivo de calcular, processar e visualizar dados estatísticos e probabilidades.

## 🚀 Arquitetura do Projeto

O projeto está dividido em duas partes principais:

### 1. Frontend (`/cliente`)
* **Framework:** Angular (v21)
* **Linguagem:** TypeScript
* **Funcionalidades:** Server-Side Rendering (SSR), testes unitários configurados, estilização e componentes modulares.

### 2. Backend (`/servidor`)
* **Ambiente de Execução:** Deno (v2)
* **Framework Web:** Hono (ultra-rápido e type-safe)
* **Base de Dados:** PostgreSQL
* **ORM:** Drizzle ORM
* **Documentação da API (Swagger):** Disponível na rota `/api-docs` (gerado a partir de `openapi.yaml`)
* **Documentação de Código (JSDoc):** Site interativo gerado via `deno doc`

---

## 🛠️ Como executar localmente

### Pré-requisitos
* [Node.js](https://nodejs.org/) (v20+)
* [Angular CLI](https://angular.io/cli) (opcional, mas recomendado)
* [Deno](https://deno.land/) (v2+)
* Base de dados PostgreSQL (local ou via Docker)

### Executar o Backend (Deno)

1. Navega para a pasta do servidor:
   ```bash
   cd servidor
   ```
2. Inicia o servidor em modo de desenvolvimento (auto-reload ativado):
   ```bash
   deno task dev
   ```
3. O servidor estará disponível em `http://localhost:8000`. Podes consultar a documentação da API em `http://localhost:8000/api-docs`.

### Executar o Frontend (Angular)

1. Navega para a pasta do cliente:
   ```bash
   cd cliente
   ```
2. Instala as dependências:
   ```bash
   npm install
   ```
3. Inicia a aplicação Angular:
   ```bash
   npm start
   ```
4. A aplicação estará disponível no browser em `http://localhost:4200`.

---

## 🧪 Testes

### Testar o Backend
```bash
cd servidor
deno task test
```

### Testar o Frontend
```bash
cd cliente
npm run test
```

---

## 🗄️ Base de Dados (Drizzle ORM)

O projeto utiliza o PostgreSQL como base de dados.

### 1. Instalação e Criação da Base de Dados

1. Certifica-te que tens o PostgreSQL instalado na tua máquina.
2. Abre a linha de comandos do PostgreSQL (`psql`) ou a tua ferramenta de gestão de BD preferida (ex: pgAdmin, DBeaver).
3. Cria a base de dados chamada `footballdb` (ou outro nome à tua escolha):
   ```sql
   CREATE DATABASE footballdb;
   ```
4. No diretório `/servidor`, cria um ficheiro `.env` (podes copiar a partir do `.env.example`) e configura a variável de ambiente `DATABASE_URL` com as credenciais da tua base de dados PostgreSQL.
   * Exemplo: `DATABASE_URL="postgres://utilizador:password@localhost:5432/footballdb"`

### 2. Gestão da Base de Dados (Drizzle)

Os comandos para a gestão da base de dados encontram-se no backend (`/servidor`):

* **Gerar migrações SQL:** `deno task db:generate`
* **Aplicar migrações na BD:** `deno task db:migrate`
* **Abrir o Drizzle Studio (interface gráfica):** `deno task db:studio`
* **Popular base de dados inicial (Seed):** `deno task db:seed`

*(Nota: Certifica-te de que tens a variável de ambiente `DATABASE_URL` configurada no ficheiro `.env` antes de executar estes comandos).*

---

## 📚 Documentação (Swagger vs JSDoc)

Este projeto utiliza dois tipos de documentação para o backend:

1. **Swagger (OpenAPI):** Documenta a *API REST* (os endpoints, rotas, JSONs de entrada/saída). Usado principalmente por clientes (Frontend) para saber como comunicar com o servidor. Acedido em `http://localhost:8000/api-docs`.

2. **Deno Doc (JSDoc):** Documenta o *código-fonte* (funções internas, ficheiros de base de dados, esquemas, tipos). Usado pela equipa de desenvolvimento para entender como o código funciona internamente.

**Para gerar e ler o Deno Doc (JSDoc):**
```bash
cd servidor
deno task doc
```
Isto criará uma pasta `/docs` dentro de `/servidor`. Para ler a documentação, basta abrir o ficheiro **`servidor/docs/index.html`** no teu navegador web preferido!

---

## ⚙️ Integração Contínua (CI/CD)

O projeto tem um pipeline de GitHub Actions configurado (`.github/workflows/ci.yml`) que executa automaticamente:
* Linter e formatação de código no Deno.
* Testes unitários do Backend.
* Instalação de dependências e build de produção do Angular.
* Testes unitários do Frontend em modo headless.