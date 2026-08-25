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

Deno.test("Integração > Endpoint de Defaults da Homepage (EP-103)", async (t) => {
  try {
    await t.step(
      "Deve selecionar a época mais recente, Portugal e primeiro campeonato na ausência de jogos",
      async () => {
        await cleanAll();

        // Inserir Épocas: 2023/2024 e 2024/2025
        await db.insert(epocas).values({ epoca: "2023/2024" });
        const [ep2] = await db.insert(epocas).values({ epoca: "2024/2025" })
          .returning();

        // Inserir Países: Espanha e Portugal
        await db.insert(paises).values({ pais: "espanha" });
        const [pPortugal] = await db.insert(paises).values({ pais: "portugal" })
          .returning();

        // Inserir Campeonatos para Portugal: Primeira Liga e Segunda Liga
        const [c1] = await db.insert(campeonatos).values({
          campeonato: "primeira liga",
          pais_id: pPortugal.id,
        }).returning();
        await db.insert(campeonatos).values({
          campeonato: "segunda liga",
          pais_id: pPortugal.id,
        });

        // Testar requisição GET /api/v1/home/defaults
        const reqV1 = new Request(
          "http://localhost:8000/api/v1/home/defaults",
          { method: "GET" },
        );
        const resV1 = await handler(reqV1);
        assertEquals(resV1.status, 200);

        const bodyV1 = await resV1.json();
        assertEquals(bodyV1.epoca_id, ep2.id); // 2024/2025 é a mais recente
        assertEquals(bodyV1.pais_id, pPortugal.id); // Portugal
        assertEquals(bodyV1.campeonato_id, c1.id); // primeira liga

        // Testar alias GET /api/home/defaults
        const reqAlias = new Request(
          "http://localhost:8000/api/home/defaults",
          { method: "GET" },
        );
        const resAlias = await handler(reqAlias);
        assertEquals(resAlias.status, 200);
        const bodyAlias = await resAlias.json();
        assertEquals(bodyAlias.epoca_id, ep2.id);
        assertEquals(bodyAlias.pais_id, pPortugal.id);
        assertEquals(bodyAlias.campeonato_id, c1.id);
      },
    );

    await t.step(
      "Deve selecionar a época, país e campeonato do jogo mais recente quando existirem jogos",
      async () => {
        await cleanAll();

        const [ep1] = await db.insert(epocas).values({ epoca: "2023/2024" })
          .returning();
        const [ep2] = await db.insert(epocas).values({ epoca: "2024/2025" })
          .returning();

        const [pPortugal] = await db.insert(paises).values({ pais: "portugal" })
          .returning();
        const [pEspanha] = await db.insert(paises).values({ pais: "espanha" })
          .returning();

        const [cPortugal] = await db.insert(campeonatos).values({
          campeonato: "primeira liga",
          pais_id: pPortugal.id,
        }).returning();

        const [cEspanha] = await db.insert(campeonatos).values({
          campeonato: "la liga",
          pais_id: pEspanha.id,
        }).returning();

        const [eqPort1] = await db.insert(equipas).values({
          equipa: "benfica",
          campeonato_id: cPortugal.id,
        }).returning();
        const [eqPort2] = await db.insert(equipas).values({
          equipa: "porto",
          campeonato_id: cPortugal.id,
        }).returning();

        const [eqEsp1] = await db.insert(equipas).values({
          equipa: "real madrid",
          campeonato_id: cEspanha.id,
        }).returning();
        const [eqEsp2] = await db.insert(equipas).values({
          equipa: "barcelona",
          campeonato_id: cEspanha.id,
        }).returning();

        // Jogo 1 (antigo): Portugal, Época 1 (2026-05-01)
        await db.insert(jogos).values({
          data_jogo: "2026-05-01",
          epoca_id: ep1.id,
          pais_id: pPortugal.id,
          campeonato_id: cPortugal.id,
          equipa1_id: eqPort1.id,
          equipa2_id: eqPort2.id,
          gtr1: 2,
          gtr2: 1,
          gint1: 1,
          gint2: 0,
        });

        // Jogo 2 (mais recente): Espanha, Época 2 (2026-05-15)
        await db.insert(jogos).values({
          data_jogo: "2026-05-15",
          epoca_id: ep2.id,
          pais_id: pEspanha.id,
          campeonato_id: cEspanha.id,
          equipa1_id: eqEsp1.id,
          equipa2_id: eqEsp2.id,
          gtr1: 3,
          gtr2: 2,
          gint1: 1,
          gint2: 1,
        });

        const req = new Request(
          "http://localhost:8000/api/v1/home/defaults",
          { method: "GET" },
        );
        const res = await handler(req);
        assertEquals(res.status, 200);

        const body = await res.json();
        // Deve preferir o jogo mais recente (Espanha, La Liga, 2024/2025)
        assertEquals(body.epoca_id, ep2.id);
        assertEquals(body.pais_id, pEspanha.id);
        assertEquals(body.campeonato_id, cEspanha.id);
      },
    );
  } finally {
    await cleanAll();
  }
});
