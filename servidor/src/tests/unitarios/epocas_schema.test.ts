import { assertEquals } from "@std/assert";
import { z } from "@zod/zod";

const epocaSchema = z.string().regex(/^\d{4}\/\d{4}$/).refine((val) => {
  const [ano1, ano2] = val.split("/").map(Number);
  return ano2 === ano1 || ano2 === ano1 + 1;
}, "A época deve ser YYYY/YYYY (ano consecutivo ou igual)");

Deno.test("Unitário - Época: Deve aceitar anos consecutivos (2025/2026)", () => {
  const valid = epocaSchema.safeParse("2025/2026");
  assertEquals(valid.success, true);
});

Deno.test("Unitário - Época: Deve aceitar anos iguais (2026/2026)", () => {
  const valid = epocaSchema.safeParse("2026/2026");
  assertEquals(valid.success, true);
});

Deno.test("Unitário - Época: Deve rejeitar letras no lugar de números (20C6/20A6)", () => {
  const invalid = epocaSchema.safeParse("20C6/20A6");
  assertEquals(invalid.success, false);
});

Deno.test("Unitário - Época: Deve rejeitar ordem inversa (2026/2025)", () => {
  const invalid = epocaSchema.safeParse("2026/2025");
  assertEquals(invalid.success, false);
  if (!invalid.success) {
    assertEquals(
      invalid.error.issues[0].message,
      "A época deve ser YYYY/YYYY (ano consecutivo ou igual)",
    );
  }
});

Deno.test("Unitário - Época: Deve rejeitar salto superior a 1 ano (2026/2028)", () => {
  const invalid = epocaSchema.safeParse("2026/2028");
  assertEquals(invalid.success, false);
  if (!invalid.success) {
    assertEquals(
      invalid.error.issues[0].message,
      "A época deve ser YYYY/YYYY (ano consecutivo ou igual)",
    );
  }
});

Deno.test("Unitário - Época: Deve rejeitar formato com separador errado", () => {
  const invalid = epocaSchema.safeParse("2025-2026");
  assertEquals(invalid.success, false);
});

Deno.test("Unitário - Época: Deve rejeitar anos incompletos", () => {
  const invalid = epocaSchema.safeParse("25/26");
  assertEquals(invalid.success, false);
});
