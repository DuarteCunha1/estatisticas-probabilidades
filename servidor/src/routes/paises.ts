import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import {
  createPais,
  deletePais,
  getAllPaises,
  updatePais,
} from "../services/pais.service.ts";
import { adminOnly, authMiddleware } from "../middlewares/auth.middleware.ts";

const PaisSchema = z.object({
  id: z.number().int().positive().openapi({
    example: 1,
    description: "O ID do país.",
  }),
  pais: z.string()
    .trim()
    .min(1, "O nome do país não pode estar vazio")
    .regex(
      /^[a-zA-ZÀ-ÿ]+( [a-zA-ZÀ-ÿ]+)*$/,
      "Dados inseridos incorretos.",
    )
    .transform((val) => val.toLowerCase())
    .openapi({
      example: "portugal",
      description: "O nome do país (em minúsculas).",
    }),
}).openapi("Pais");

const PaisNovoSchema = PaisSchema.omit({ id: true }).openapi("PaisNovo");

const ParamsSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).openapi({
    param: {
      name: "id",
      in: "path",
    },
    example: 1,
    description: "O ID do país.",
  }),
});

const ErrorSchema = z.object({
  error: z.string(),
}).openapi("ErrorResponse");

const getPaisesRoute = createRoute({
  method: "get",
  path: "/",
  summary: "Obter todos os países",
  description: "Retorna uma lista de todos os países registados. (Público)",
  responses: {
    200: {
      description: "Lista de países retornada com sucesso.",
      content: {
        "application/json": {
          schema: z.array(PaisSchema),
        },
      },
    },
  },
  tags: ["Paises"],
});

const postPaisRoute = createRoute({
  method: "post",
  path: "/",
  summary: "Criar um novo país (Admin)",
  description:
    "Cria um novo país com base nos dados fornecidos. Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    body: {
      content: {
        "application/json": {
          schema: PaisNovoSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "País criado com sucesso.",
      content: { "application/json": { schema: PaisSchema } },
    },
    409: {
      description: "País já existe.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados inseridos incorretos.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Paises"],
});

const putPaisRoute = createRoute({
  method: "put",
  path: "/{id}",
  summary: "Atualizar um país (Admin)",
  description:
    "Atualiza um país existente com base no ID e nos dados fornecidos. Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    params: ParamsSchema,
    body: {
      content: {
        "application/json": {
          schema: PaisNovoSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "País atualizado com sucesso.",
      content: { "application/json": { schema: PaisSchema } },
    },
    404: {
      description: "País não encontrado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    409: {
      description: "País já existe.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados inseridos incorretos.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Paises"],
});

const deletePaisRoute = createRoute({
  method: "delete",
  path: "/{id}",
  summary: "Remover um país (Admin)",
  description:
    "Remove um país existente com base no ID. Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    params: ParamsSchema,
  },
  responses: {
    200: {
      description: "País removido com sucesso.",
      content: {
        "application/json": { schema: z.object({ message: z.string() }) },
      },
    },
    400: {
      description: "País com dependências (campeonatos, jogos).",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "País não encontrado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Paises"],
});

const paisesRouter = new OpenAPIHono();

paisesRouter.openapi(getPaisesRoute, async (c) => {
  const result = await getAllPaises();
  return c.json(result);
});

paisesRouter.openapi(postPaisRoute, async (c) => {
  const { pais } = c.req.valid("json");
  const result = await createPais(pais);

  if (typeof result === "object" && result !== null && "error" in result) {
    const statusCode = result.error === "País já existe" ? 409 : 422;
    return c.json({ error: String(result.error) }, statusCode);
  }
  return c.json(result, 201);
});

paisesRouter.openapi(putPaisRoute, async (c) => {
  const { id } = c.req.valid("param");
  const { pais } = c.req.valid("json");
  const result = await updatePais(id, pais);

  if (typeof result === "object" && result !== null && "error" in result) {
    if (result.error === "País não encontrado") {
      return c.json({ error: String(result.error) }, 404);
    }
    if (result.error === "País já existe") {
      return c.json({ error: String(result.error) }, 409);
    }
    return c.json({ error: String(result.error) }, 422);
  }

  return c.json(result, 200);
});

paisesRouter.openapi(deletePaisRoute, async (c) => {
  const { id } = c.req.valid("param");
  const result = await deletePais(id);

  if (typeof result === "object" && result !== null && "error" in result) {
    const statusCode = result.error === "País não encontrado" ? 404 : 400;
    return c.json({ error: String(result.error) }, statusCode);
  }
  return c.json(result, 200);
});

export default paisesRouter;
