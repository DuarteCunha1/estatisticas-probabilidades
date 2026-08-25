import { assertEquals } from "@std/assert";
import { db } from "../../db/db.ts";
import {
  campeonatos,
  epocas,
  equipas,
  jogos,
  paises,
} from "../../db/schema.ts";
import { sql } from "drizzle-orm";
import { handler } from "../../../main.ts";

async function cleanAll() {
  await db.execute(
    sql`TRUNCATE TABLE ${jogos}, ${equipas}, ${campeonatos}, ${paises}, ${epocas} RESTART IDENTITY CASCADE`,
  );
}

Deno.test("Integração > Endpoint de Classificação de Campeonato (EP-101)", async (t) => {
  try {
    await t.step(
      "Deve retornar 404 quando o campeonato não existe",
      async () => {
        await cleanAll();
        const req = new Request(
          "http://localhost:8000/api/v1/campeonatos/99999/classificacao",
          { method: "GET" },
        );
        const res = await handler(req);
        assertEquals(res.status, 404);
        const body = await res.json();
        assertEquals(body.error, "Campeonato não encontrado");
      },
    );

    await t.step(
      "Deve retornar 400 para ID de campeonato inválido",
      async () => {
        const req = new Request(
          "http://localhost:8000/api/v1/campeonatos/abc/classificacao",
          { method: "GET" },
        );
        const res = await handler(req);
        assertEquals(res.status, 400);
      },
    );

    await t.step(
      "Deve calcular corretamente a classificação do campeonato",
      async () => {
        await cleanAll();
        const [ep] = await db.insert(epocas).values({ epoca: "2024/2025" })
          .returning();
        const [p] = await db.insert(paises).values({ pais: "portugal" })
          .returning();
        const [c] = await db.insert(campeonatos).values({
          campeonato: "primeira liga",
          pais_id: p.id,
        }).returning();

        const [eq1] = await db.insert(equipas).values({
          equipa: "benfica",
          campeonato_id: c.id,
        }).returning();

        const [eq2] = await db.insert(equipas).values({
          equipa: "porto",
          campeonato_id: c.id,
        }).returning();

        const [eq3] = await db.insert(equipas).values({
          equipa: "sporting",
          campeonato_id: c.id,
        }).returning();

        // Benfica 2 x 1 Porto (Benfica +3pt, Porto +0pt)
        await db.insert(jogos).values({
          data_jogo: "2026-05-01",
          epoca_id: ep.id,
          pais_id: p.id,
          campeonato_id: c.id,
          equipa1_id: eq1.id,
          equipa2_id: eq2.id,
          gtr1: 2,
          gtr2: 1,
          gint1: 1,
          gint2: 0,
        });

        // Porto 1 x 1 Sporting (Porto +1pt, Sporting +1pt)
        await db.insert(jogos).values({
          data_jogo: "2026-05-08",
          epoca_id: ep.id,
          pais_id: p.id,
          campeonato_id: c.id,
          equipa1_id: eq2.id,
          equipa2_id: eq3.id,
          gtr1: 1,
          gtr2: 1,
          gint1: 0,
          gint2: 0,
        });

        const req = new Request(
          `http://localhost:8000/api/v1/campeonatos/${c.id}/classificacao`,
          { method: "GET" },
        );
        const res = await handler(req);
        assertEquals(res.status, 200);

        const body = await res.json();
        assertEquals(Array.isArray(body), true);
        assertEquals(body.length, 3);

        // Benfica: 1 jogo, 1v, 0e, 0d, 2gm, 1gs, 3pts
        assertEquals(body[0].team_name, "benfica");
        assertEquals(body[0].pontos, 3);
        assertEquals(body[0].jogos, 1);
        assertEquals(body[0].vitorias, 1);
        assertEquals(body[0].empates, 0);
        assertEquals(body[0].derrotas, 0);
        assertEquals(body[0].golos_marcados, 2);
        assertEquals(body[0].golos_sofridos, 1);

        // Sporting & Porto empatados em 1pt. Sporting (1 jg, 0v, 1e, 0d, 1gm, 1gs, 1pt), Porto (2 jg, 0v, 1e, 1d, 2gm, 3gs, 1pt)
        // Desempate: Sporting tem -0 de dif (1-1) vs Porto -1 (2-3), logo Sporting em 2º
        assertEquals(body[1].team_name, "sporting");
        assertEquals(body[1].pontos, 1);

        assertEquals(body[2].team_name, "porto");
        assertEquals(body[2].pontos, 1);
      },
    );
  } finally {
    await cleanAll();
  }
});
