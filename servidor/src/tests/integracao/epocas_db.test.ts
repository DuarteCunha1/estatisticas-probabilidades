import { assertEquals, assertRejects } from "@std/assert";
import { db } from "../../db/db.ts";
import { epocas } from "../../db/schema.ts";
import { sql } from "drizzle-orm";

async function cleanEpocas() {
  await db.execute(sql`TRUNCATE TABLE ${epocas} RESTART IDENTITY CASCADE`);
}

Deno.test("Integração > Tabela Epocas", async (t) => {
  try {
    await t.step(
      "Deve inserir uma época válida (consecutiva - 2025/2026)",
      async () => {
        await cleanEpocas();
        const [inserted] = await db.insert(epocas).values({
          epoca: "2025/2026",
        })
          .returning();
        assertEquals(inserted.epoca, "2025/2026");
      },
    );

    await t.step(
      "Deve inserir uma época válida (anos iguais - 2026/2026)",
      async () => {
        const [inserted] = await db.insert(epocas).values({
          epoca: "2026/2026",
        })
          .returning();
        assertEquals(inserted.epoca, "2026/2026");
      },
    );

    await t.step(
      "Deve rejeitar letras no lugar de números (20C6/20A6)",
      async () => {
        await assertRejects(
          async () => {
            await db.insert(epocas).values({ epoca: "20C6/20A6" });
          },
          Error,
          "violates check",
        );
      },
    );

    await t.step("Deve rejeitar anos invertidos (2026/2025)", async () => {
      await assertRejects(
        async () => {
          await db.insert(epocas).values({ epoca: "2026/2025" });
        },
        Error,
        "violates check",
      );
    });

    await t.step(
      "Deve rejeitar salto superior a 1 ano (2025/2027)",
      async () => {
        await assertRejects(
          async () => {
            await db.insert(epocas).values({ epoca: "2025/2027" });
          },
          Error,
          "violates check",
        );
      },
    );

    await t.step(
      "Deve rejeitar formato com separador errado (2025-2026)",
      async () => {
        await assertRejects(
          async () => {
            await db.insert(epocas).values({ epoca: "2025-2026" });
          },
          Error,
          "violates check",
        );
      },
    );

    await t.step("Deve rejeitar anos incompletos (25/26)", async () => {
      await assertRejects(
        async () => {
          await db.insert(epocas).values({ epoca: "25/26" });
        },
        Error,
        "violates check",
      );
    });

    await t.step("Deve impedir épocas duplicadas", async () => {
      await cleanEpocas();
      await db.insert(epocas).values({ epoca: "2024/2025" });
      await assertRejects(
        async () => {
          await db.insert(epocas).values({ epoca: "2024/2025" });
        },
        Error,
        "unique constraint",
      );
    });
  } finally {
    await cleanEpocas();
  }
});
