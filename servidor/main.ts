import { OpenAPIHono } from "@hono/zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";
import epocasRouter from "./src/routes/epocas.ts";
import paisesRouter from "./src/routes/paises.ts";
import campeonatosRouter from "./src/routes/campeonatos.ts";
import equipasRouter from "./src/routes/equipas.ts";
import jogosRouter from "./src/routes/jogos.ts";
import utilizadoresRouter from "./src/routes/utilizadores.ts";
import authRouter from "./src/routes/auth.ts";
import homeRouter from "./src/routes/home.ts";
import estatisticasRouter from "./src/routes/estatisticas.ts";
import analiseRouter from "./src/routes/analise.ts";
import { client } from "./src/db/db.ts";
import { cors } from "@hono/hono/cors";

export const app = new OpenAPIHono();

app.use("*", cors());

app.get(
  "/docs",
  swaggerUI({
    url: "/openapi.json",
  }),
);

app.get("/", (c) => {
  return c.text("Olá do servidor Deno com Hono! 🚀");
});

const apiV1 = new OpenAPIHono();
apiV1.route("/epocas", epocasRouter);
apiV1.route("/paises", paisesRouter);
apiV1.route("/campeonatos", campeonatosRouter);
apiV1.route("/equipas", equipasRouter);
apiV1.route("/jogos", jogosRouter);
apiV1.route("/utilizadores", utilizadoresRouter);
apiV1.route("/auth", authRouter);
apiV1.route("/home", homeRouter);
apiV1.route("/estatisticas", estatisticasRouter);
apiV1.route("/analise", analiseRouter);

app.route("/api/v1", apiV1);
app.route("/api/home", homeRouter);
app.route("/api/estatisticas", estatisticasRouter);
app.route("/api/analise", analiseRouter);

app.openAPIRegistry.registerComponent("securitySchemes", "Bearer", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

app.doc("/openapi.json", {
  openapi: "3.0.0",
  info: {
    title: "Estatísticas e Probabilidades API",
    version: "1.0.0",
    description: "Uma API para fornecer dados sobre estatísticas de futebol.",
  },
  servers: [
    {
      url: "http://localhost:8000",
      description: "Servidor de desenvolvimento local",
    },
  ],
});

export const handler = app.fetch;

if (import.meta.main) {
  try {
    const testClient = await client.connect();
    testClient.release();

    console.log("Base de dados conectada com sucesso!");
    console.log("Swagger UI disponível em http://localhost:8000/docs");
    Deno.serve(handler);
    console.log("Servidor a correr em http://localhost:8000");
  } catch (err) {
    console.error("Erro ao iniciar o servidor:", err);
  }
}
