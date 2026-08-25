import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { getHomeDefaults } from "../services/home.service.ts";

const homeRouter = new OpenAPIHono();

const HomeDefaultsSchema = z.object({
  epoca_id: z.number().int().nullable().openapi({
    example: 1,
    description: "ID da época selecionada por omissão.",
  }),
  pais_id: z.number().int().nullable().openapi({
    example: 1,
    description: "ID do país selecionado por omissão.",
  }),
  campeonato_id: z.number().int().nullable().openapi({
    example: 1,
    description: "ID do campeonato selecionado por omissão.",
  }),
}).openapi("HomeDefaultsResponse");

const getHomeDefaultsRoute = createRoute({
  method: "get",
  path: "/defaults",
  summary: "Obter configurações padrão da Homepage",
  description:
    "Retorna os IDs da Época, País e Campeonato que devem ser pré-carregados inicialmente na Homepage. (Público)",
  responses: {
    200: {
      description: "Configurações padrão da Homepage retornadas com sucesso.",
      content: {
        "application/json": { schema: HomeDefaultsSchema },
      },
    },
  },
  tags: ["Homepage"],
});

homeRouter.openapi(getHomeDefaultsRoute, async (c) => {
  const result = await getHomeDefaults();
  return c.json(result, 200);
});

export default homeRouter;
