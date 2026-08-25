import { assertEquals } from "@std/assert";
import { z } from "@zod/zod";

const insertEquipaSchema = z.object({
  equipa: z.string()
    .trim()
    .toLowerCase()
    .transform((val) => val.replace(/\s+/g, " "))
    .refine((val) => /^[a-zà-ÿ0-9.-]+( [a-zà-ÿ0-9.-]+)*$/.test(val), {
      message: "Formato de nome de equipa inválido",
    }),
  campeonato_id: z.number().int().positive("ID do campeonato inválido"),
  ativo: z.boolean().default(true),
});

Deno.test("Unitário > Equipa Schema (Zod)", async (t) => {
  await t.step("Deve converter para minúsculas", () => {
    const input = { equipa: "Bayern Munchen 04", campeonato_id: 1 };
    const result = insertEquipaSchema.parse(input);
    assertEquals(result.equipa, "bayern munchen 04");
  });

  await t.step("Deve limpar os espaços no início, e no fim", () => {
    const input = { equipa: "  bayern munchen 04  ", campeonato_id: 1 };
    const result = insertEquipaSchema.parse(input);
    assertEquals(result.equipa, "bayern munchen 04");
  });

  await t.step("Deve limpar mais de um espaço entre palavras", () => {
    const input = { equipa: "bayern   munchen  04", campeonato_id: 1 };
    const result = insertEquipaSchema.parse(input);
    assertEquals(result.equipa, "bayern munchen 04");
  });

  await t.step("Deve aceitar acentos, pontos e hífens", () => {
    const input = { equipa: "st. étienne-clube", campeonato_id: 1 };
    const result = insertEquipaSchema.parse(input);
    assertEquals(result.equipa, "st. étienne-clube");
  });

  await t.step("Deve aceitar numeros no nome da equipa", () => {
    const input = { equipa: "schalke 04", campeonato_id: 1 };
    const result = insertEquipaSchema.parse(input);
    assertEquals(result.equipa, "schalke 04");
  });

  await t.step("Deve rejeitar outros caracteres especiais", () => {
    const result = insertEquipaSchema.safeParse({
      equipa: "porto!",
      campeonato_id: 1,
    });
    assertEquals(result.success, false);
  });

  await t.step(
    "Deve rejeitar se o campeonato_id não for um número válido",
    () => {
      const result = insertEquipaSchema.safeParse({
        equipa: "benfica",
        campeonato_id: "um",
      });
      assertEquals(result.success, false);
    },
  );
});
