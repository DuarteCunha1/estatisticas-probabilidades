import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import {
  createCampeonato,
  deleteCampeonato,
  getAllCampeonatos,
  getClassificacaoByCampeonatoId,
  updateCampeonato,
} from "../services/campeonato.service.ts";
import { getEquipasByCampeonatoId } from "../services/equipa.service.ts";
import { adminOnly, authMiddleware } from "../middlewares/auth.middleware.ts";

const CampeonatoSchema = z.object({
  id: z.number().int().positive().openapi({
    example: 1,
    description: "O ID do campeonato.",
  }),
  campeonato: z.string()
    .trim()
    .toLowerCase()
    .min(1, "O nome do campeonato é obrigatório")
    .regex(
      /^[a-zà-ÿ0-9.\-]+( [a-zà-ÿ0-9.\-]+)*$/,
      "Formato inválido: use apenas minúsculas, números, pontos e hífens",
    )
    .openapi({
      example: "liga portugal",
    }),
  pais_id: z.number({
    message: "A seleção de um país é obrigatória",
  }).int().positive(
    "O ID do país é obrigatório e deve ser numérico",
  ).openapi({
    example: 1,
    description: "O ID do país associado.",
  }),
}).openapi("Campeonato");

const CampeonatoNovaSchema = CampeonatoSchema.omit({ id: true }).openapi(
  "CampeonatoNovo",
);

const ParamsSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).openapi({
    param: {
      name: "id",
      in: "path",
    },
    example: 2,
    description: "O ID do campeonato.",
  }),
});

const ErrorSchema = z.object({
  error: z.string(),
}).openapi("ErrorResponse");

const getCampeonatosRoute = createRoute({
  method: "get",
  path: "/",
  summary: "Obter todos os campeonatos",
  description:
    "Retorna uma lista de todos os campeonatos registados, ordenados por ordem crescente por país. (Público)",
  responses: {
    200: {
      description: "Lista de campeonatos retornada com sucesso.",
      content: {
        "application/json": {
          schema: z.array(CampeonatoSchema),
        },
      },
    },
  },
  tags: ["Campeonatos"],
});

const getCampeonatoEquipasRoute = createRoute({
  method: "get",
  path: "/{id}/equipas",
  summary: "Obter equipas de um campeonato",
  description:
    "Retorna a lista de equipas associadas a um determinado campeonato. (Público)",
  request: {
    params: ParamsSchema,
  },
  responses: {
    200: {
      description: "Lista de equipas retornada com sucesso.",
      content: {
        "application/json": {
          schema: z.array(z.any()),
        },
      },
    },
    400: {
      description: "ID inválido.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Campeonatos"],
});

const postCampeonatoRoute = createRoute({
  method: "post",
  path: "/",
  summary: "Criar novo campeonato (Admin)",
  description: "Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    body: { content: { "application/json": { schema: CampeonatoNovaSchema } } },
  },
  responses: {
    201: {
      description: "Campeonato criado com sucesso",
      content: { "application/json": { schema: CampeonatoSchema } },
    },
    400: {
      description: "País associado não existe.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    409: {
      description: "Campeonato já existe",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados introduzidos inválidos",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Campeonatos"],
});

const putCampeonatoRoute = createRoute({
  method: "put",
  path: "/{id}",
  summary: "Atualizar campeonato (Admin)",
  description: "Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: {
    params: ParamsSchema,
    body: { content: { "application/json": { schema: CampeonatoNovaSchema } } },
  },
  responses: {
    200: {
      description: "Campeonato atualizado com sucesso",
      content: { "application/json": { schema: CampeonatoSchema } },
    },
    400: {
      description: "Erro na atualização",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "Campeonato não encontrado",
      content: { "application/json": { schema: ErrorSchema } },
    },
    409: {
      description: "Campeonato já existe",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados introduzidos inválidos",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Campeonatos"],
});

const deleteCampeonatoRoute = createRoute({
  method: "delete",
  path: "/{id}",
  summary: "Remover campeonato (Admin)",
  description: "Requer privilégios de Administrador.",
  middleware: [authMiddleware, adminOnly] as const,
  security: [{ Bearer: [] }],
  request: { params: ParamsSchema },
  responses: {
    200: {
      description: "Campeonato removido com sucesso",
      content: {
        "application/json": { schema: z.object({ message: z.string() }) },
      },
    },
    400: {
      description: "Existem equipas ou jogos associados",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "Campeonato não encontrado",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Campeonatos"],
});

const campeonatosRouter = new OpenAPIHono();

campeonatosRouter.openapi(getCampeonatoEquipasRoute, async (c) => {
  const { id } = c.req.valid("param");
  const result = await getEquipasByCampeonatoId(id);
  return c.json(result, 200);
});

campeonatosRouter.openapi(getCampeonatosRoute, async (c) => {
  const result = await getAllCampeonatos();
  return c.json(result, 200);
});

campeonatosRouter.openapi(postCampeonatoRoute, async (c) => {
  const { campeonato, pais_id } = c.req.valid("json");
  const result = await createCampeonato(campeonato, pais_id);

  if (typeof result === "object" && result !== null && "error" in result) {
    const errorMsg = String(result.error);
    const status = errorMsg === "Campeonato já existe" ? 409 : 400;
    return c.json({ error: errorMsg }, status);
  }

  return c.json(result, 201);
});

campeonatosRouter.openapi(putCampeonatoRoute, async (c) => {
  const { id } = c.req.valid("param");
  const { campeonato, pais_id } = c.req.valid("json");
  const result = await updateCampeonato(id, campeonato, pais_id);

  if (typeof result === "object" && result !== null && "error" in result) {
    const errorMsg = String(result.error);
    if (errorMsg === "Campeonato não encontrado") {
      return c.json({ error: errorMsg }, 404);
    }
    return c.json({ error: errorMsg }, 400);
  }

  return c.json(result, 200);
});

campeonatosRouter.openapi(deleteCampeonatoRoute, async (c) => {
  const { id } = c.req.valid("param");
  const result = await deleteCampeonato(id);

  if (typeof result === "object" && result !== null && "error" in result) {
    const errorMsg = String(result.error);
    if (errorMsg === "Campeonato não encontrado") {
      return c.json({ error: errorMsg }, 404);
    }
    return c.json({ error: errorMsg }, 400);
  }

  return c.json(result, 200);
});

const ClassificacaoItemSchema = z.object({
  team_name: z.string().openapi({
    example: "benfica",
    description: "Nome da equipa",
  }),
  pontos: z.number().int().openapi({
    example: 10,
    description: "Total de pontos acumulados",
  }),
  jogos: z.number().int().openapi({
    example: 4,
    description: "Total de jogos realizados",
  }),
  vitorias: z.number().int().openapi({
    example: 3,
    description: "Número de vitórias",
  }),
  empates: z.number().int().openapi({
    example: 1,
    description: "Número de empates",
  }),
  derrotas: z.number().int().openapi({
    example: 0,
    description: "Número de derrotas",
  }),
  golos_marcados: z.number().int().openapi({
    example: 8,
    description: "Golos marcados (pró)",
  }),
  golos_sofridos: z.number().int().openapi({
    example: 2,
    description: "Golos sofridos (contra)",
  }),
}).openapi("ClassificacaoItem");

const getClassificacaoRoute = createRoute({
  method: "get",
  path: "/{id}/classificacao",
  summary: "Obter classificação de um campeonato",
  description:
    "Calcula e retorna a tabela de classificação detalhada de um determinado campeonato.",
  request: {
    params: ParamsSchema,
  },
  responses: {
    200: {
      description: "Classificação retornada com sucesso.",
      content: {
        "application/json": {
          schema: z.array(ClassificacaoItemSchema),
        },
      },
    },
    400: {
      description: "ID de campeonato inválido.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "Campeonato não encontrado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Campeonatos"],
});

campeonatosRouter.openapi(getClassificacaoRoute, async (c) => {
  const { id } = c.req.valid("param");
  const result = await getClassificacaoByCampeonatoId(id);

  if (typeof result === "object" && result !== null && "error" in result) {
    const errorMsg = String(result.error);
    if (errorMsg === "Campeonato não encontrado") {
      return c.json({ error: errorMsg }, 404);
    }
    return c.json({ error: errorMsg }, 400);
  }

  return c.json(result, 200);
});

export default campeonatosRouter;
