import { assertEquals, assertRejects } from "@std/assert";
import { db } from "../../db/db.ts";
import { campeonatos, equipas, paises } from "../../db/schema.ts";
import { sql } from "drizzle-orm";

async function cleanAll() {
  await db.execute(
    sql`TRUNCATE TABLE ${equipas}, ${campeonatos}, ${paises} RESTART IDENTITY CASCADE`,
  );
}

Deno.test("Integração > Tabela Equipas", async (t) => {
  try {
    await t.step("Deve inserir equipa com números", async () => {
      await cleanAll();
      const [p] = await db.insert(paises).values({ pais: "alemanha" })
        .returning();
      const [c] = await db.insert(campeonatos).values({
        campeonato: "bundesliga",
        pais_id: p.id,
      }).returning();

      const [e] = await db.insert(equipas).values({
        equipa: "schalke 04",
        campeonato_id: c.id,
      }).returning();

      assertEquals(e.equipa, "schalke 04");
    });

    await t.step("Deve inserir equipa com pontos", async () => {
      await cleanAll();
      const [p] = await db.insert(paises).values({ pais: "portugal" })
        .returning();
      const [c] = await db.insert(campeonatos).values({
        campeonato: "liga portugal",
        pais_id: p.id,
      }).returning();

      const [e] = await db.insert(equipas).values({
        equipa: "f.c. porto",
        campeonato_id: c.id,
      }).returning();

      assertEquals(e.equipa, "f.c. porto");
    });

    await t.step("Deve inserir equipa com hífens", async () => {
      await cleanAll();
      const [p] = await db.insert(paises).values({ pais: "bélgica" })
        .returning();
      const [c] = await db.insert(campeonatos).values({
        campeonato: "bélgica - pro league",
        pais_id: p.id,
      }).returning();

      const [e] = await db.insert(equipas).values({
        equipa: "zulte-waregem",
        campeonato_id: c.id,
      }).returning();

      assertEquals(e.equipa, "zulte-waregem");
    });

    await t.step("Deve falhar se houver espaços duplos", async () => {
      const [c] = await db.select().from(campeonatos).limit(1);
      await assertRejects(
        async () => {
          await db.insert(equipas).values({
            equipa: "real  madrid",
            campeonato_id: c.id,
          });
        },
        Error,
        "equipa_format_check",
      );
    });

    await t.step("Deve falhar se maiúsculas", async () => {
      const [c] = await db.select().from(campeonatos).limit(1);
      await assertRejects(
        async () => {
          await db.insert(equipas).values({
            equipa: "Real Madrid",
            campeonato_id: c.id,
          });
        },
        Error,
        "equipa_format_check",
      );
    });

    await t.step(
      "Deve impedir nomes de equipas duplicados no mesmo campeonato",
      async () => {
        const [c] = await db.select().from(campeonatos).limit(1);
        await db.insert(equipas).values({
          equipa: "porto",
          campeonato_id: c.id,
        });

        await assertRejects(
          async () => {
            await db.insert(equipas).values({
              equipa: "porto",
              campeonato_id: c.id,
            });
          },
          Error,
          "equipa_campeonato_unique",
        );
      },
    );

    await t.step(
      "Deve rejeitar se o campeonato_id não existir (FK)",
      async () => {
        await assertRejects(
          async () => {
            await db.insert(equipas).values({
              equipa: "equipa órfã",
              campeonato_id: 9999,
            });
          },
          Error,
          "violates foreign key constraint",
        );
      },
    );
  } finally {
    await cleanAll();
  }
});
