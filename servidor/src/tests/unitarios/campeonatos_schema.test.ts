import { assertEquals } from "@std/assert";
import { z } from "@zod/zod";

const insertCampeonatoSchema = z.object({
  campeonato: z.string()
    .trim()
    .toLowerCase()
    .transform((val) => val.replace(/\s+/g, " "))
    .refine((val) => /^[a-zà-ÿ0-9.-]+( [a-zà-ÿ0-9.-]+)*$/.test(val), {
      message: "Formato de nome inválido",
    }),
  pais_id: z.number().int().positive(),
});

Deno.test("Unitário > Campeonato Schema (Zod)", async (t) => {
  await t.step("Deve converter para minúsculas", () => {
    const result = insertCampeonatoSchema.parse({
      campeonato: "LIGA",
      pais_id: 1,
    });
    assertEquals(result.campeonato, "liga");
  });

  await t.step("Deve limpar espaços no início e no fim", () => {
    const result = insertCampeonatoSchema.parse({
      campeonato: "  liga  ",
      pais_id: 1,
    });
    assertEquals(result.campeonato, "liga");
  });

  await t.step("Deve limpar mais de um espaço entre palavras", () => {
    const result = insertCampeonatoSchema.parse({
      campeonato: "primeira    liga",
      pais_id: 1,
    });
    assertEquals(result.campeonato, "primeira liga");
  });

  await t.step("Deve aceitar nomes compostos com acentos e números", () => {
    const resultSimples = insertCampeonatoSchema.parse({
      campeonato: "2 divisao países baixos",
      pais_id: 1,
    });
    assertEquals(resultSimples.campeonato, "2 divisao países baixos");
  });

  await t.step("Deve aceitar números no nome (ex: liga 1)", () => {
    const result = insertCampeonatoSchema.parse({
      campeonato: "liga 1",
      pais_id: 1,
    });
    assertEquals(result.campeonato, "liga 1");
  });

  await t.step(
    "Deve rejeitar caracteres especiais (exceto letras, números, . e -)",
    () => {
      const result = insertCampeonatoSchema.safeParse({
        campeonato: "liga_portugal!",
        pais_id: 1,
      });
      assertEquals(result.success, false);
    },
  );

  await t.step("Deve aceitar hífens e pontos", () => {
    const result = insertCampeonatoSchema.parse({
      campeonato: "liga-2 b. futebol",
      pais_id: 1,
    });
    assertEquals(result.campeonato, "liga-2 b. futebol");
  });

  await t.step("Deve rejeitar se o pais_id não for um número válido", () => {
    const result = insertCampeonatoSchema.safeParse({
      campeonato: "liga",
      pais_id: "um",
    });
    assertEquals(result.success, false);
  });
});
