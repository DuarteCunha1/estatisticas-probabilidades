import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import {
  createJogo,
  deleteJogo,
  getAllJogos,
  getResultadosJogos,
  updateJogo,
} from "../services/jogo.service.ts";
import { adminOnly, authMiddleware } from "../middlewares/auth.middleware.ts";

const EpocaRefSchema = z.object({
  id: z.number(),
  epoca: z.string(),
});

const PaisRefSchema = z.object({
  id: z.number(),
  pais: z.string(),
});

const CampeonatoRefSchema = z.object({
  id: z.number(),
  campeonato: z.string(),
});

const EquipaRefSchema = z.object({
  id: z.number(),
  equipa: z.string(),
});

const JogoBaseSchema = z.object({
  id: z.number().int().positive().openapi({
    example: 1,
    description: "O ID do jogo.",
  }),
  data_jogo: z.string()
    .trim()
    .min(1, "A data do jogo é obrigatória")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "O formato da data deve ser YYYY-MM-DD")
    .openapi({
      example: "2024-03-15",
      description: "Data da realização do jogo (YYYY-MM-DD).",
    }),
  epoca_id: z.number().int().positive("ID de época inválido"),
  pais_id: z.number().int().positive("ID de país inválido"),
  campeonato_id: z.number().int().positive("ID de campeonato inválido"),
  equipa1_id: z.number().int().positive("ID de equipa da casa inválido"),
  equipa2_id: z.number().int().positive("ID de equipa de fora inválido"),
  gtr1: z.number().int().min(0, "Golos não podem ser negativos").nullable()
    .optional(),
  gtr2: z.number().int().min(0, "Golos não podem ser negativos").nullable()
    .optional(),
  gint1: z.number().int().min(0, "Golos não podem ser negativos").nullable()
    .optional(),
  gint2: z.number().int().min(0, "Golos não podem ser negativos").nullable()
    .optional(),
});

const JogoComDetalhesSchema = JogoBaseSchema.extend({
  epoca: EpocaRefSchema,
  pais: PaisRefSchema,
  campeonato: CampeonatoRefSchema,
  equipa1: EquipaRefSchema,
  equipa2: EquipaRefSchema,
}).openapi("JogoComDetalhes");

const JogoCreateSchema = JogoBaseSchema.omit({ id: true })
  .extend({
    gtr1: z.number({
      message: "Golos no tempo regulamentar (casa) são obrigatórios",
    }).int().min(0, "Golos não podem ser negativos"),
    gtr2: z.number({
      message: "Golos no tempo regulamentar (fora) são obrigatórios",
    }).int().min(0, "Golos não podem ser negativos"),
    gint1: z.number({ message: "Golos ao intervalo (casa) são obrigatórios" })
      .int().min(0, "Golos não podem ser negativos"),
    gint2: z.number({ message: "Golos ao intervalo (fora) são obrigatórios" })
      .int().min(0, "Golos não podem ser negativos"),
  })
  .refine((data) => data.equipa1_id !== data.equipa2_id, {
    message: "A equipa da casa não pode ser a mesma que a equipa de fora",
    path: ["equipa2_id"],
  })
  .refine((data) => data.gtr1 >= data.gint1, {
    message:
      "Os golos ao intervalo não podem ser superiores aos golos no tempo regulamentar",
    path: ["gint1"],
  })
  .refine((data) => data.gtr2 >= data.gint2, {
    message:
      "Os golos ao intervalo não podem ser superiores aos golos no tempo regulamentar",
    path: ["gint2"],
  })
  .openapi("JogoCreate");

const ParamsSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).openapi({
    param: { name: "id", in: "path" },
    description: "O ID do jogo.",
    example: 1,
  }),
});

const ErrorSchema = z.object({
  error: z.string(),
}).openapi("ErrorResponse");

const getJogosRoute = createRoute({
  method: "get",
  path: "/",
  summary: "Obter todos os jogos",
  description:
    "Retorna uma lista de todos os jogos registados com os dados associados detalhados (JOINs), por ordem crescente de data. Requer autenticação.",
  middleware: [authMiddleware] as const,
  security: [{ Bearer: [] }],
  responses: {
    200: {
      description: "Lista de jogos retornada com sucesso.",
      content: {
        "application/json": { schema: z.array(JogoComDetalhesSchema) },
      },
    },
  },
  tags: ["Jogos"],
});

const postJogoRoute = createRoute({
  method: "post",
  path: "/",
  summary: "Criar um novo jogo (Admin)",
  description:
    "Cria um novo jogo validando regras de negócio como evitar equipas iguais no mesmo jogo. Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    body: { content: { "application/json": { schema: JogoCreateSchema } } },
  },
  responses: {
    201: {
      description: "Jogo registado com sucesso.",
      content: { "application/json": { schema: JogoBaseSchema } },
    },
    400: {
      description:
        "Erro de validação de negócio (ex: equipa não pertence ao campeonato).",
      content: { "application/json": { schema: ErrorSchema } },
    },
    409: {
      description:
        "Já existe um jogo registado para esta data, campeonato e equipas.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description:
        "Erro de validação (ex: equipas iguais ou payload incorreto).",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Jogos"],
});

const putJogoRoute = createRoute({
  method: "put",
  path: "/{id}",
  summary: "Atualizar um jogo (Admin)",
  description:
    "Atualiza um jogo existente com base no ID. Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    params: ParamsSchema,
    body: { content: { "application/json": { schema: JogoCreateSchema } } },
  },
  responses: {
    200: {
      description: "Jogo atualizado com sucesso.",
      content: { "application/json": { schema: JogoBaseSchema } },
    },
    400: {
      description: "ID inválido ou erro de validação de negócio.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "Jogo não encontrado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    409: {
      description:
        "Já existe um jogo registado para esta data, campeonato e equipas.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados inseridos incorretos.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Jogos"],
});

const deleteJogoRoute = createRoute({
  method: "delete",
  path: "/{id}",
  summary: "Remover um jogo (Admin)",
  description:
    "Remove um jogo existente com base no ID. Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    params: ParamsSchema,
  },
  responses: {
    200: {
      description: "Jogo eliminado com sucesso.",
      content: {
        "application/json": { schema: z.object({ message: z.string() }) },
      },
    },
    404: {
      description: "Jogo não encontrado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Jogos"],
});

const jogosRouter = new OpenAPIHono();

jogosRouter.openapi(getJogosRoute, async (c) => {
  const result = await getAllJogos();
  return c.json(result);
});

jogosRouter.openapi(postJogoRoute, async (c) => {
  const payload = c.req.valid("json");
  const result = await createJogo(payload);

  if (typeof result === "object" && result !== null && "error" in result) {
    const errorMsg = String(result.error);
    if (errorMsg.includes("já existe")) {
      return c.json({ error: errorMsg }, 409);
    }
    if (
      errorMsg.includes("não pertence ao campeonato") ||
      errorMsg.includes("não existe")
    ) {
      return c.json({ error: errorMsg }, 400);
    }
    return c.json({ error: errorMsg }, 422);
  }

  return c.json(result, 201);
});

jogosRouter.openapi(putJogoRoute, async (c) => {
  const { id } = c.req.valid("param");
  const payload = c.req.valid("json");
  const result = await updateJogo(id, payload);

  if (typeof result === "object" && result !== null && "error" in result) {
    const errorMsg = String(result.error);
    if (errorMsg === "Jogo não encontrado") {
      return c.json({ error: errorMsg }, 404);
    }
    if (errorMsg.includes("já existe")) {
      return c.json({ error: errorMsg }, 409);
    }
    if (errorMsg.includes("não existe")) {
      return c.json({ error: errorMsg }, 400);
    }
    return c.json({ error: errorMsg }, 422);
  }

  return c.json(result, 200);
});

jogosRouter.openapi(deleteJogoRoute, async (c) => {
  const { id } = c.req.valid("param");
  const result = await deleteJogo(id);

  if (typeof result === "object" && result !== null && "error" in result) {
    return c.json({ error: String(result.error) }, 404);
  }

  return c.json(result, 200);
});

const ResultadosQuerySchema = z.object({
  campeonato_id: z.string().optional().transform((v) =>
    v ? Number(v) : undefined
  ).openapi({
    param: { name: "campeonato_id", in: "query" },
    description: "Filtrar por ID de campeonato.",
    example: 1,
  }),
  epoca_id: z.string().optional().transform((v) => v ? Number(v) : undefined)
    .openapi({
      param: { name: "epoca_id", in: "query" },
      description: "Filtrar por ID de época.",
      example: 1,
    }),
});

const getResultadosRoute = createRoute({
  method: "get",
  path: "/resultados",
  summary: "Obter resultados de jogos com filtro",
  description:
    "Retorna os jogos que possuem resultados registados, com filtro opcional por campeonato_id e epoca_id, ordenados da data mais recente para a mais antiga.",
  request: {
    query: ResultadosQuerySchema,
  },
  responses: {
    200: {
      description: "Lista de resultados de jogos retornada com sucesso.",
      content: {
        "application/json": { schema: z.array(JogoComDetalhesSchema) },
      },
    },
  },
  tags: ["Jogos"],
});

jogosRouter.openapi(getResultadosRoute, async (c) => {
  const { campeonato_id, epoca_id } = c.req.valid("query");
  const result = await getResultadosJogos({ campeonato_id, epoca_id });
  return c.json(result, 200);
});

export default jogosRouter;
