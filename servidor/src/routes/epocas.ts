import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import {
  createEpoca,
  deleteEpoca,
  getAllEpocas,
  updateEpoca,
} from "../services/epoca.service.ts";
import { adminOnly, authMiddleware } from "../middlewares/auth.middleware.ts";

const EpocaSchema = z.object({
  id: z.number().int().positive().openapi({
    example: 1,
    description: "O ID da época.",
  }),
  epoca: z.string()
    .length(9, "A época deve ter o formato YYYY/YYYY (9 caracteres)")
    .regex(/^[0-9]{4}\/[0-9]{4}$/, "Formato inválido. Use YYYY/YYYY")
    .refine((val) => {
      const [ano1, ano2] = val.split("/").map(Number);
      return ano2 === ano1 + 1 || ano2 === ano1;
    }, {
      message:
        "O segundo ano deve ser igual ao primeiro ou o ano imediatamente seguinte.",
    })
    .openapi({
      example: "2023/2024",
      description:
        "A descrição da época no formato YYYY/YYYY (ex: 2023/2024 ou 2023/2023).",
    }),
}).openapi("Epoca");

const EpocaNovaSchema = EpocaSchema.omit({ id: true }).openapi("EpocaNova");

const ParamsSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).openapi({
    param: {
      name: "id",
      in: "path",
    },
    example: 123,
    description: "O ID da época.",
  }),
});

const ErrorSchema = z.object({
  error: z.string(),
}).openapi("ErrorResponse");

const getEpocasRoute = createRoute({
  method: "get",
  path: "/",
  summary: "Obter todas as épocas",
  description:
    "Retorna uma lista de todas as épocas registadas, ordenadas por ordem decrescente. (Público)",
  responses: {
    200: {
      description: "Lista de épocas retornada com sucesso.",
      content: {
        "application/json": {
          schema: z.array(EpocaSchema),
        },
      },
    },
  },
  tags: ["Epocas"],
});

const postEpocaRoute = createRoute({
  method: "post",
  path: "/",
  summary: "Criar uma nova época (Admin)",
  description:
    "Cria uma nova época com base nos dados fornecidos. Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    body: {
      content: {
        "application/json": {
          schema: EpocaNovaSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "Época criada com sucesso.",
      content: { "application/json": { schema: EpocaSchema } },
    },
    409: {
      description: "Época já existe.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados inseridos incorretos.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Epocas"],
});

const putEpocaRoute = createRoute({
  method: "put",
  path: "/{id}",
  summary: "Atualizar uma época (Admin)",
  description:
    "Atualiza uma época existente com base no ID e nos dados fornecidos. Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    params: ParamsSchema,
    body: {
      content: {
        "application/json": {
          schema: EpocaNovaSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Época atualizada com sucesso.",
      content: { "application/json": { schema: EpocaSchema } },
    },
    404: {
      description: "Época não encontrada.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    409: {
      description: "Época já existe.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados inseridos incorretos.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Epocas"],
});

const deleteEpocaRoute = createRoute({
  method: "delete",
  path: "/{id}",
  summary: "Remover uma época (Admin)",
  description:
    "Remove uma época existente com base no ID. Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    params: ParamsSchema,
  },
  responses: {
    200: {
      description: "Época removida com sucesso.",
      content: {
        "application/json": { schema: z.object({ message: z.string() }) },
      },
    },
    400: {
      description: "ID inválido ou época com jogos associados.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "Época não encontrada.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Epocas"],
});

const epocasRouter = new OpenAPIHono();

epocasRouter.openapi(getEpocasRoute, async (c) => {
  const result = await getAllEpocas();
  return c.json(result);
});

epocasRouter.openapi(postEpocaRoute, async (c) => {
  const { epoca } = c.req.valid("json");
  const result = await createEpoca(epoca);

  if (typeof result === "object" && result !== null && "error" in result) {
    if (result.error === "Época já existe") {
      return c.json({ error: String(result.error) }, 409);
    }
    return c.json({ error: String(result.error) }, 422);
  }

  return c.json(result, 201);
});

epocasRouter.openapi(putEpocaRoute, async (c) => {
  const { id } = c.req.valid("param");
  const { epoca } = c.req.valid("json");
  const result = await updateEpoca(id, epoca);

  if (typeof result === "object" && result !== null && "error" in result) {
    if (result.error === "Época não encontrada") {
      return c.json({ error: String(result.error) }, 404);
    }
    if (result.error === "Época já existe") {
      return c.json({ error: String(result.error) }, 409);
    }
    return c.json({ error: String(result.error) }, 422);
  }
  return c.json(result, 200);
});

epocasRouter.openapi(deleteEpocaRoute, async (c) => {
  const { id } = c.req.valid("param");
  const result = await deleteEpoca(id);

  if (typeof result === "object" && result !== null && "error" in result) {
    if (result.error === "Época não encontrada") {
      return c.json({ error: String(result.error) }, 404);
    }
    if (
      result.error === "Não é possível apagar uma época com jogos associados"
    ) {
      return c.json({ error: String(result.error) }, 400);
    }
  }
  return c.json({ message: String(result.message) }, 200);
});

export default epocasRouter;
