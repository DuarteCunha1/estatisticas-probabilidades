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

Deno.test("Integração > Endpoint de Resultados de Jogos (EP-102)", async (t) => {
  try {
    await t.step(
      "Deve retornar apenas jogos com resultado registado e ordenados por data descrescente",
      async () => {
        await cleanAll();
        const [ep1] = await db.insert(epocas).values({ epoca: "2024/2025" })
          .returning();
        const [ep2] = await db.insert(epocas).values({ epoca: "2025/2026" })
          .returning();
        const [p] = await db.insert(paises).values({ pais: "portugal" })
          .returning();
        const [c1] = await db.insert(campeonatos).values({
          campeonato: "primeira liga",
          pais_id: p.id,
        }).returning();
        const [c2] = await db.insert(campeonatos).values({
          campeonato: "segunda liga",
          pais_id: p.id,
        }).returning();

        const [eq1] = await db.insert(equipas).values({
          equipa: "benfica",
          campeonato_id: c1.id,
        }).returning();
        const [eq2] = await db.insert(equipas).values({
          equipa: "porto",
          campeonato_id: c1.id,
        }).returning();
        const [eq3] = await db.insert(equipas).values({
          equipa: "feirense",
          campeonato_id: c2.id,
        }).returning();
        const [eq4] = await db.insert(equipas).values({
          equipa: "penafiel",
          campeonato_id: c2.id,
        }).returning();

        // Jogo 1: Mais antigo (2026-05-01) - Primeira Liga, Época 1 - 2x1
        await db.insert(jogos).values({
          data_jogo: "2026-05-01",
          epoca_id: ep1.id,
          pais_id: p.id,
          campeonato_id: c1.id,
          equipa1_id: eq1.id,
          equipa2_id: eq2.id,
          gtr1: 2,
          gtr2: 1,
          gint1: 1,
          gint2: 0,
        });

        // Jogo 2: Mais recente (2026-05-10) - Primeira Liga, Época 1 - 3x0
        await db.insert(jogos).values({
          data_jogo: "2026-05-10",
          epoca_id: ep1.id,
          pais_id: p.id,
          campeonato_id: c1.id,
          equipa1_id: eq2.id,
          equipa2_id: eq1.id,
          gtr1: 3,
          gtr2: 0,
          gint1: 2,
          gint2: 0,
        });

        // Jogo 3: Segunda Liga, Época 2 - 1x1 (2026-05-05)
        await db.insert(jogos).values({
          data_jogo: "2026-05-05",
          epoca_id: ep2.id,
          pais_id: p.id,
          campeonato_id: c2.id,
          equipa1_id: eq3.id,
          equipa2_id: eq4.id,
          gtr1: 1,
          gtr2: 1,
          gint1: 0,
          gint2: 0,
        });

        // 1. Consulta geral sem filtros -> deve retornar todos ordenados por data descrescente (2026-05-10, 2026-05-05, 2026-05-01)
        const reqAll = new Request(
          "http://localhost:8000/api/v1/jogos/resultados",
          { method: "GET" },
        );
        const resAll = await handler(reqAll);
        assertEquals(resAll.status, 200);

        const bodyAll = await resAll.json();
        assertEquals(bodyAll.length, 3);
        assertEquals(bodyAll[0].data_jogo, "2026-05-10");
        assertEquals(bodyAll[1].data_jogo, "2026-05-05");
        assertEquals(bodyAll[2].data_jogo, "2026-05-01");

        // 2. Consulta filtrando por campeonato_id e epoca_id (c1 e ep1)
        const reqFiltered = new Request(
          `http://localhost:8000/api/v1/jogos/resultados?campeonato_id=${c1.id}&epoca_id=${ep1.id}`,
          { method: "GET" },
        );
        const resFiltered = await handler(reqFiltered);
        assertEquals(resFiltered.status, 200);

        const bodyFiltered = await resFiltered.json();
        assertEquals(bodyFiltered.length, 2);
        assertEquals(bodyFiltered[0].data_jogo, "2026-05-10");
        assertEquals(bodyFiltered[1].data_jogo, "2026-05-01");
      },
    );
  } finally {
    await cleanAll();
  }
});
