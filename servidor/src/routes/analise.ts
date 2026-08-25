import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { getAnaliseMercado } from "../services/analise.service.ts";
import { authMiddleware } from "../middlewares/auth.middleware.ts";

const QtdPctSchema = z.object({
  qtd: z.number().int().min(0),
  pct: z.number().min(0).max(100),
});

const Mercado1X2Schema = z.object({
  vitoria_casa: QtdPctSchema,
  empate: QtdPctSchema,
  vitoria_fora: QtdPctSchema,
});

const MercadoUnderOverSchema = z.object({
  o05: QtdPctSchema,
  u05: QtdPctSchema,
  o15: QtdPctSchema,
  u15: QtdPctSchema,
  o25: QtdPctSchema,
  u25: QtdPctSchema,
  o35: QtdPctSchema,
  u35: QtdPctSchema,
  o45: QtdPctSchema,
  u45: QtdPctSchema,
});

const MercadoAmbasMarcamSchema = z.object({
  sim: QtdPctSchema,
  nao: QtdPctSchema,
});

const BlocoMercadoPeriodoSchema = z.object({
  total_jogos: z.number().int().min(0),
  mercado1X2: Mercado1X2Schema,
  underOver: MercadoUnderOverSchema,
  ambasMarcam: MercadoAmbasMarcamSchema,
});

const BlocoMercadoSchema = z.object({
  TR: BlocoMercadoPeriodoSchema,
  INT: BlocoMercadoPeriodoSchema,
  "2P": BlocoMercadoPeriodoSchema,
});

const AnaliseMercadoResponseSchema = z.object({
  campeonato: BlocoMercadoSchema,
  equipa1: BlocoMercadoSchema,
  equipa2: BlocoMercadoSchema,
  equipa1_casa: BlocoMercadoSchema.optional(),
  equipa2_fora: BlocoMercadoSchema.optional(),
  modelo: BlocoMercadoSchema.optional(),
}).openapi("AnaliseMercadoResponse");

const AnaliseQuerySchema = z.object({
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

const getAnaliseMercadoRoute = createRoute({
  method: "get",
  path: "/mercado",
  summary:
    "Obter análise unificada de mercados de apostas/estatísticas (EP-60)",
  description:
    "Devolve percentagens dos mercados 1X2, Under/Over (0.5 a 4.5) e Ambas Marcam (BTTS) para TR, INT e 2P para Campeonato, Equipa 1 e Equipa 2.",
  security: [{ Bearer: [] }],
  request: {
    query: AnaliseQuerySchema,
  },
  responses: {
    200: {
      description: "Análise de mercado devolvida com sucesso.",
      content: {
        "application/json": { schema: AnaliseMercadoResponseSchema },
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
  tags: ["Análise"],
});

const analiseRouter = new OpenAPIHono();
analiseRouter.use("*", authMiddleware);

analiseRouter.openapi(getAnaliseMercadoRoute, async (c) => {
  const { epoca_id, campeonato_id, equipa1_id, equipa2_id } = c.req.valid(
    "query",
  );

  if (equipa1_id === equipa2_id) {
    return c.json(
      { error: "As equipas selecionadas devem ser diferentes." },
      400,
    );
  }

  const result = await getAnaliseMercado(
    epoca_id,
    campeonato_id,
    equipa1_id,
    equipa2_id,
  );

  return c.json(result, 200);
});

export default analiseRouter;
