import { assertEquals, assertRejects } from "@std/assert";
import { db } from "../../db/db.ts";
import { paises } from "../../db/schema.ts";
import { sql } from "drizzle-orm";

async function cleanPaises() {
  await db.execute(sql`TRUNCATE TABLE ${paises} RESTART IDENTITY CASCADE`);
}

Deno.test("Integração > Tabela Paises", async (t) => {
  try {
    await t.step("Deve inserir um país corretamente formatado", async () => {
      await cleanPaises();
      const [inserted] = await db.insert(paises).values({ pais: "portugal" })
        .returning();
      assertEquals(inserted.pais, "portugal");
    });

    await t.step(
      "Deve falhar se houver maiúsculas (Check Violation)",
      async () => {
        await assertRejects(
          async () => {
            await db.insert(paises).values({ pais: "Espanha" });
          },
          Error,
          "pais_format_check",
        );
      },
    );

    await t.step(
      "Deve falhar se houver espaços no inicio e no fim",
      async () => {
        await assertRejects(
          async () => {
            await db.insert(paises).values({ pais: " países baixos " });
          },
          Error,
          "pais_format_check",
        );
      },
    );

    await t.step("Deve falhar se houver espaços duplos no banco", async () => {
      await assertRejects(
        async () => {
          await db.insert(paises).values({ pais: "países  baixos" });
        },
        Error,
        "pais_format_check",
      );
    });

    await t.step("Deve falhar se houver números", async () => {
      await assertRejects(
        async () => {
          await db.insert(paises).values({ pais: "portugal1" });
        },
        Error,
        "pais_format_check",
      );
    });

    await t.step("Deve falhar se houver caracteres especiais", async () => {
      await assertRejects(
        async () => {
          await db.insert(paises).values({ pais: "portugal@" });
        },
        Error,
        "pais_format_check",
      );
    });

    await t.step(
      "Deve impedir nomes de países duplicados (Unique Constraint)",
      async () => {
        await cleanPaises();
        await db.insert(paises).values({ pais: "frança" });
        await assertRejects(
          async () => {
            await db.insert(paises).values({ pais: "frança" });
          },
          Error,
          "paises_pais_unique",
        );
      },
    );
  } finally {
    await cleanPaises();
  }
});
