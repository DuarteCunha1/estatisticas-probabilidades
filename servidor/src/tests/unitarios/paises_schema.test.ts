import { assertEquals } from "@std/assert";
import { z } from "@zod/zod";

const insertPaisSchema = z.object({
  pais: z.string()
    .trim()
    .toLowerCase()
    .transform((val) => val.replace(/\s+/g, " "))
    .refine((val) => /^[a-zà-ÿ]+( [a-zà-ÿ]+)*$/.test(val), {
      message: "Formato inválido",
    }),
});

Deno.test("Unitário > Pais Schema (Zod)", async (t) => {
  await t.step("Deve converter para minúsculas", () => {
    const input = "PORTUGAL";
    const result = insertPaisSchema.parse({ pais: input });
    assertEquals(result.pais, "portugal");
  });

  await t.step("Deve limpar espaços no inicio e fim", () => {
    const input = "  portugal  ";
    const result = insertPaisSchema.parse({ pais: input });
    assertEquals(result.pais, "portugal");
  });

  await t.step("Deve limpar espaços entre palavras", () => {
    const input = "países    baixos";
    const result = insertPaisSchema.parse({ pais: input });
    assertEquals(result.pais, "países baixos");
  });

  await t.step("Deve aceitar nomes compostos com acentos", () => {
    const input = "países baixos";
    const result = insertPaisSchema.parse({ pais: input });
    assertEquals(result.pais, "países baixos");
  });

  await t.step("Deve rejeitar números ou caracteres especiais", () => {
    const resultado = insertPaisSchema.safeParse({ pais: "portugal123" });
    assertEquals(resultado.success, false);
  });
});
