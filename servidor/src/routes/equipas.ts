import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import {
  createEquipa,
  deleteEquipa,
  getAllEquipas,
  updateEquipa,
} from "../services/equipa.service.ts";
import { adminOnly, authMiddleware } from "../middlewares/auth.middleware.ts";

const EquipaSchema = z.object({
  id: z.number().int().positive().openapi({
    example: 1,
    description: "O ID da equipa.",
  }),
  equipa: z.string()
    .trim()
    .min(1, "O nome da equipa é obrigatório")
    .transform((val) => val.toLowerCase())
    .pipe(
      z.string().regex(
        /^[a-zà-ÿ0-9.\-]+( [a-zà-ÿ0-9.\-]+)*$/,
        "Formato de nome de equipa inválido",
      ),
    )
    .openapi({
      example: "benfica",
      description: "Nome da equipa (minúsculas, sem espaços extra).",
    }),
  campeonato_id: z.number().int().positive("ID do campeonato inválido"),
  ativo: z.boolean().default(true).openapi({
    example: true,
    description: "Estado da equipa (ativa/inativa)",
  }),
}).openapi("Equipa");

const EquipaNovaSchema = EquipaSchema.pick({
  equipa: true,
  campeonato_id: true,
}).extend({
  ativo: z.boolean().default(true).optional(),
}).openapi("EquipaNova");

const EquipaUpdateSchema = EquipaSchema.pick({
  equipa: true,
  campeonato_id: true,
}).extend({
  ativo: z.boolean().optional(),
}).openapi("EquipaUpdate");

const EquipaComCampeonatoSchema = EquipaSchema.extend({
  campeonato: z.object({
    id: z.number(),
    campeonato: z.string(),
    pais_id: z.number(),
    pais_nome: z.string(),
  }),
}).openapi("EquipaComCampeonato");

const ParamsSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).openapi({
    param: { name: "id", in: "path" },
    description: "O ID da equipa.",
    example: 1,
  }),
});

const ErrorSchema = z.object({
  error: z.string(),
}).openapi("ErrorResponse");

const getEquipasRoute = createRoute({
  method: "get",
  path: "/",
  summary: "Obter todas as equipas",
  description: "Retorna a lista de equipas. Requer autenticação.",
  middleware: [authMiddleware] as const,
  security: [{ Bearer: [] }],
  responses: {
    200: {
      description:
        "Lista de todas as equipas com os respetivos campeonatos e países.",
      content: {
        "application/json": { schema: z.array(EquipaComCampeonatoSchema) },
      },
    },
  },
  tags: ["Equipas"],
});

const postEquipaRoute = createRoute({
  method: "post",
  path: "/",
  summary: "Criar uma nova equipa (Admin)",
  description: "Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    body: { content: { "application/json": { schema: EquipaNovaSchema } } },
  },
  responses: {
    201: {
      description: "Equipa criada com sucesso.",
      content: { "application/json": { schema: EquipaSchema } },
    },
    400: {
      description: "Campeonato não encontrado ou erro de formatação.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    409: {
      description: "Essa equipa já existe nesse campeonato.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados inválidos.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Equipas"],
});

const putEquipaRoute = createRoute({
  method: "put",
  path: "/{id}",
  summary: "Atualizar uma equipa (Admin)",
  description: "Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    params: ParamsSchema,
    body: { content: { "application/json": { schema: EquipaUpdateSchema } } },
  },
  responses: {
    200: {
      description: "Equipa atualizada com sucesso.",
      content: { "application/json": { schema: EquipaSchema } },
    },
    400: {
      description: "Campeonato não encontrado ou erro de formatação.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "Equipa não encontrada.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    409: {
      description: "Essa equipa já existe nesse campeonato.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados inválidos.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Equipas"],
});

const deleteEquipaRoute = createRoute({
  method: "delete",
  path: "/{id}",
  summary: "Remover uma equipa (Admin)",
  description: "Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    params: ParamsSchema,
  },
  responses: {
    200: {
      description: "Equipa removida com sucesso.",
      content: {
        "application/json": { schema: z.object({ message: z.string() }) },
      },
    },
    400: {
      description: "Não é possível eliminar uma equipa com jogos associados.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "Equipa não encontrada.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Equipas"],
});

const equipasRouter = new OpenAPIHono();

equipasRouter.openapi(getEquipasRoute, async (c) => {
  const result = await getAllEquipas();
  return c.json(result, 200);
});

equipasRouter.openapi(postEquipaRoute, async (c) => {
  const { equipa, campeonato_id, ativo } = c.req.valid("json");
  const result = await createEquipa(equipa, campeonato_id, ativo ?? true);

  if (typeof result === "object" && result !== null && "error" in result) {
    const errorMsg = String(result.error);
    if (errorMsg.includes("já existe")) return c.json({ error: errorMsg }, 409);
    if (errorMsg.includes("não existe")) {
      return c.json({ error: errorMsg }, 400);
    }
    return c.json({ error: errorMsg }, 422);
  }
  return c.json(result, 201);
});

equipasRouter.openapi(putEquipaRoute, async (c) => {
  const { id } = c.req.valid("param");
  const { equipa, campeonato_id, ativo } = c.req.valid("json");
  const result = await updateEquipa(id, equipa, campeonato_id, ativo);

  if (typeof result === "object" && result !== null && "error" in result) {
    const errorMsg = String(result.error);
    if (errorMsg === "Equipa não encontrada") {
      return c.json({ error: errorMsg }, 404);
    }
    if (errorMsg.includes("já existe")) return c.json({ error: errorMsg }, 409);
    if (errorMsg.includes("não existe")) {
      return c.json({ error: errorMsg }, 400);
    }
    return c.json({ error: errorMsg }, 422);
  }
  return c.json(result, 200);
});

equipasRouter.openapi(deleteEquipaRoute, async (c) => {
  const { id } = c.req.valid("param");
  const result = await deleteEquipa(id);

  if (typeof result === "object" && result !== null && "error" in result) {
    const errorMsg = String(result.error);
    const statusCode = errorMsg === "Equipa não encontrada" ? 404 : 400;
    return c.json({ error: errorMsg }, statusCode);
  }
  return c.json({ message: String(result.message) }, 200);
});

export default equipasRouter;
