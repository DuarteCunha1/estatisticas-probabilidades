import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { getEstatisticasGolos } from "../services/estatisticas.service.ts";
import { authMiddleware } from "../middlewares/auth.middleware.ts";

const MatrizSchema = z.array(z.array(z.number().int().min(0))).openapi({
  example: Array.from({ length: 10 }, () => Array(10).fill(0)),
});

const TotaisGolosSchema = z.object({
  marcados: z.number().int().min(0),
  sofridos: z.number().int().min(0),
});

const BlocoSomasSchema = z.object({
  TR: TotaisGolosSchema,
  INT: TotaisGolosSchema,
  "2P": TotaisGolosSchema,
});

const Array10Schema = z.array(z.number().int().min(0));

const Matriz6x10Schema = z.object({
  MTR: Array10Schema,
  STR: Array10Schema,
  MINT: Array10Schema,
  SINT: Array10Schema,
  M2P: Array10Schema,
  S2P: Array10Schema,
});

const BlocoSchema = z.object({
  matriz6x10: Matriz6x10Schema.optional(),
  TR: MatrizSchema,
  INT: MatrizSchema,
  "2P": MatrizSchema,
  somas: BlocoSomasSchema.optional(),
}).openapi("BlocoEstatisticas");

const MatrizFloatSchema = z.array(z.array(z.number()));

const Matriz3x10x10Schema = z.object({
  TR: MatrizFloatSchema,
  INT: MatrizFloatSchema,
  "2P": MatrizFloatSchema,
}).openapi("Matriz3x10x10");

const GolosEstatisticasSchema = z.object({
  campeonato: BlocoSchema,
  equipa1: BlocoSchema,
  equipa2: BlocoSchema,
  matriz3x10x10: Matriz3x10x10Schema.optional(),
}).openapi("GolosEstatisticasResponse");

const GolosQuerySchema = z.object({
  epoca_id: z.string().regex(/^\d+$/).transform(Number).openapi({
    param: { name: "epoca_id", in: "query" },
    example: 1,
  }),
  campeonato_id: z.string().regex(/^\d+$/).transform(Number).openapi({
    param: { name: "campeonato_id", in: "query" },
    example: 1,
  }),
  equipa1_id: z.string().regex(/^\d+$/).transform(Number).openapi({
    param: { name: "equipa1_id", in: "query" },
    example: 1,
  }),
  equipa2_id: z.string().regex(/^\d+$/).transform(Number).openapi({
    param: { name: "equipa2_id", in: "query" },
    example: 2,
  }),
});

const ErrorSchema = z.object({
  error: z.string(),
}).openapi("ErrorResponse");

const getGolosEstatisticasRoute = createRoute({
  method: "get",
  path: "/golos",
  summary: "Obter distribuição de frequências de golos (EP-52)",
  description:
    "Devolve matrizes 10x10 de frequências de golos marcados e sofridos para Campeonato, Equipa 1 (Visitado) e Equipa 2 (Visitante) nos períodos TR, INT e 2P.",
  security: [{ Bearer: [] }],
  request: {
    query: GolosQuerySchema,
  },
  responses: {
    200: {
      description:
        "Distribuição de frequências de golos devolvida com sucesso.",
      content: {
        "application/json": { schema: GolosEstatisticasSchema },
      },
    },
    400: {
      description: "Parâmetros inválidos.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    401: {
      description: "Não autorizado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Estatísticas"],
});

const estatisticasRouter = new OpenAPIHono();
estatisticasRouter.use("*", authMiddleware);

estatisticasRouter.openapi(getGolosEstatisticasRoute, async (c) => {
  const { epoca_id, campeonato_id, equipa1_id, equipa2_id } = c.req.valid(
    "query",
  );

  if (equipa1_id === equipa2_id) {
    return c.json(
      { error: "As equipas selecionadas devem ser diferentes." },
      400,
    );
  }

  const result = await getEstatisticasGolos(
    epoca_id,
    campeonato_id,
    equipa1_id,
    equipa2_id,
  );

  return c.json(result, 200);
});

export default estatisticasRouter;
