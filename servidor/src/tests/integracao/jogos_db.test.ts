import { assertEquals, assertRejects } from "@std/assert";
import { db } from "../../db/db.ts";
import {
  campeonatos,
  epocas,
  equipas,
  jogos,
  paises,
} from "../../db/schema.ts";
import { sql } from "drizzle-orm";

async function setup() {
  await db.execute(
    sql`TRUNCATE TABLE ${jogos}, ${equipas}, ${campeonatos}, ${epocas}, ${paises} RESTART IDENTITY CASCADE`,
  );

  const [p] = await db.insert(paises).values({ pais: "portugal" }).returning();
  const [e] = await db.insert(epocas).values({ epoca: "2025/2026" })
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

  return { paisId: p.id, epocaId: e.id, campId: c.id, e1: eq1.id, e2: eq2.id };
}

Deno.test("Integração > Tabela Jogos", async (t) => {
  const ids = await setup();
  try {
    await t.step(
      "Deve permitir inserir calendário futuro (golos NULL)",
      async () => {
        const [jogo] = await db.insert(jogos).values({
          data_jogo: "2026-12-01",
          epoca_id: ids.epocaId,
          pais_id: ids.paisId,
          campeonato_id: ids.campId,
          equipa1_id: ids.e1,
          equipa2_id: ids.e2,
        }).returning();
        assertEquals(jogo.data_jogo, "2026-12-01");
        assertEquals(jogo.gtr1, null);
      },
    );

    await t.step("Deve falhar se gtr < gint (Constraint Lógica)", async () => {
      await assertRejects(
        async () => {
          await db.insert(jogos).values({
            data_jogo: "2026-05-20",
            epoca_id: ids.epocaId,
            pais_id: ids.paisId,
            campeonato_id: ids.campId,
            equipa1_id: ids.e1,
            equipa2_id: ids.e2,
            gint1: 2,
            gtr1: 1,
          });
        },
        Error,
        "violates check",
      );
    });

    await t.step(
      "Deve impedir o mesmo jogo no mesmo dia (Unique Constraint)",
      async () => {
        const jogoData = {
          data_jogo: "2026-06-01",
          epoca_id: ids.epocaId,
          pais_id: ids.paisId,
          campeonato_id: ids.campId,
          equipa1_id: ids.e1,
          equipa2_id: ids.e2,
        };

        await db.insert(jogos).values(jogoData);

        await assertRejects(
          async () => await db.insert(jogos).values(jogoData),
          Error,
          "jogo_unico_unique",
        );
      },
    );

    await t.step(
      "Deve rejeitar inserção se apenas gint1 for NULL e os restantes preenchidos",
      async () => {
        await assertRejects(
          async () => {
            await db.insert(jogos).values({
              data_jogo: "2026-05-10",
              epoca_id: ids.epocaId,
              pais_id: ids.paisId,
              campeonato_id: ids.campId,
              equipa1_id: ids.e1,
              equipa2_id: ids.e2,
              gtr1: 2,
              gtr2: 1,
              gint2: 0,
            });
          },
          Error,
          "campos_golos_completos_check",
        );
      },
    );
  } finally {
    await db.execute(
      sql`TRUNCATE TABLE ${jogos}, ${equipas}, ${campeonatos}, ${epocas}, ${paises} RESTART IDENTITY CASCADE`,
    );
  }
});
