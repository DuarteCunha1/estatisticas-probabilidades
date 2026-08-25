import { assertEquals, assertRejects } from "@std/assert";
import { db } from "../../db/db.ts";
import { campeonatos, paises } from "../../db/schema.ts";
import { sql } from "drizzle-orm";

async function cleanAll() {
  await db.execute(
    sql`TRUNCATE TABLE ${campeonatos}, ${paises} RESTART IDENTITY CASCADE`,
  );
}

Deno.test("Integração > Tabela Campeonatos", async (t) => {
  try {
    await t.step(
      "Deve inserir um campeonato com números e acentos (liga 1)",
      async () => {
        await cleanAll();
        const [pais] = await db.insert(paises).values({ pais: "portugal" })
          .returning();

        const [camp] = await db.insert(campeonatos).values({
          campeonato: "liga 1",
          pais_id: pais.id,
        }).returning();

        assertEquals(camp.campeonato, "liga 1");
      },
    );

    await t.step(
      "Deve falhar se houver maiúsculas (Check Constraint)",
      async () => {
        const [pais] = await db.select().from(paises).limit(1);
        await assertRejects(
          async () => {
            await db.insert(campeonatos).values({
              campeonato: "LIGA UM",
              pais_id: pais.id,
            });
          },
          Error,
          "campeonato_format_check",
        );
      },
    );

    await t.step(
      "Deve falhar se houver espaços no início ou no fim (Check Constraint)",
      async () => {
        const [pais] = await db.select().from(paises).limit(1);
        await assertRejects(
          async () => {
            await db.insert(campeonatos).values({
              campeonato: " liga um ",
              pais_id: pais.id,
            });
          },
          Error,
          "campeonato_format_check",
        );
      },
    );

    await t.step(
      "Deve falhar se houver espaços duplos no meio",
      async () => {
        const [pais] = await db.select().from(paises).limit(1);
        await assertRejects(
          async () => {
            await db.insert(campeonatos).values({
              campeonato: "liga  um",
              pais_id: pais.id,
            });
          },
          Error,
          "campeonato_format_check",
        );
      },
    );

    await t.step(
      "Deve permitir hífens e pontos na base de dados",
      async () => {
        const [pais] = await db.select().from(paises).limit(1);
        const [camp] = await db.insert(campeonatos).values({
          campeonato: "u.d. leiria-b",
          pais_id: pais.id,
        }).returning();

        assertEquals(camp.campeonato, "u.d. leiria-b");
      },
    );

    await t.step(
      "Deve falhar se o pais_id não existir (FK Constraint)",
      async () => {
        await assertRejects(
          async () => {
            await db.insert(campeonatos).values({
              campeonato: "liga fantasma",
              pais_id: 99999,
            });
          },
          Error,
          "violates foreign key constraint",
        );
      },
    );

    await t.step(
      "Deve permitir o mesmo nome de campeonato em países diferentes",
      async () => {
        await cleanAll();
        const [p1] = await db.insert(paises).values({ pais: "portugal" })
          .returning();
        const [p2] = await db.insert(paises).values({ pais: "espanha" })
          .returning();

        const [c1] = await db.insert(campeonatos).values({
          campeonato: "taça",
          pais_id: p1.id,
        }).returning();

        const [c2] = await db.insert(campeonatos).values({
          campeonato: "taça",
          pais_id: p2.id,
        }).returning();

        assertEquals(c1.campeonato, "taça");
        assertEquals(c2.campeonato, "taça");
      },
    );

    await t.step(
      "Deve impedir o mesmo nome de campeonato no mesmo país",
      async () => {
        await cleanAll();
        const [pais] = await db.insert(paises).values({ pais: "frança" })
          .returning();

        await db.insert(campeonatos).values({
          campeonato: "ligue 1",
          pais_id: pais.id,
        });

        await assertRejects(
          async () => {
            await db.insert(campeonatos).values({
              campeonato: "ligue 1",
              pais_id: pais.id,
            });
          },
          Error,
          "campeonato_pais_unique",
        );
      },
    );
  } finally {
    await cleanAll();
  }
});
