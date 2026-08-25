import { assertEquals } from "@std/assert";
import { z } from "@zod/zod";

export const insertUtilizadorSchema = z.object({
  nome: z.string()
    .min(3, "O nome é obrigatório")
    .transform((val) => val.trim().replace(/\s+/g, " "))
    .refine((val) => val.length >= 3, {
      message: "O nome deve ter pelo menos 3 caracteres",
    }),
  email: z.string()
    .email({ message: "Formato de email inválido" })
    .transform((val) => val.trim().toLowerCase())
    .refine((val) => !val.includes(" "), {
      message: "O email não pode conter espaços",
    }),
  password: z.string()
    .min(12, "A password deve ter pelo menos 12 caracteres")
    .max(255),
  role: z.enum(["ADMIN", "USER"]).default("USER"),
});

Deno.test("Unitário > Utilizadores Schema (Zod)", async (t) => {
  await t.step("Deve aceitar um utilizador válido", () => {
    const validUser = {
      nome: "Tiago Silva",
      email: "tiago@exemplo.com",
      password: "um_hash_muito_longo_e_seguro_com_mais_de_40_caracteres",
      role: "USER",
    };
    const result = insertUtilizadorSchema.safeParse(validUser);
    assertEquals(result.success, true);
  });

  await t.step("Deve rejeitar email com formato inválido", () => {
    const result = insertUtilizadorSchema.safeParse({
      nome: "Tiago",
      email: "email-sem-arroba.com",
      password: "hash_seguro_com_mais_de_quarenta_caracteres_aqui",
    });
    assertEquals(result.success, false);
  });

  await t.step("Deve rejeitar nome demasiado curto ou apenas espaços", () => {
    const result = insertUtilizadorSchema.safeParse({
      nome: "  A  ",
      email: "tiago@exemplo.com",
      password: "hash_seguro_com_mais_de_quarenta_caracteres_aqui",
    });
    assertEquals(result.success, false);
  });

  await t.step("Deve rejeitar password com menos de 12 caracteres", () => {
    const result = insertUtilizadorSchema.safeParse({
      nome: "Tiago Silva",
      email: "tiago@mail.com",
      password: "curta123", // 8 caracteres (Falha)
    });

    assertEquals(result.success, false);
    if (!result.success) {
      const msg = result.error.flatten().fieldErrors.password?.[0];
      assertEquals(msg, "A password deve ter pelo menos 12 caracteres");
    }
  });
});
