import { assertEquals } from "@std/assert";
import { z } from "@zod/zod";

const insertJogoSchema = z.object({
  data_jogo: z.string().date({
    message: "Formato de data inválido (deve ser YYYY-MM-DD)",
  }),
  epoca_id: z.number().int().positive("ID de época inválido"),
  pais_id: z.number().int().positive("ID de país inválido"),
  campeonato_id: z.number().int().positive("ID de campeonato inválido"),
  equipa1_id: z.number().int().positive("ID de equipa da casa inválido"),
  equipa2_id: z.number().int().positive("ID de equipa de fora inválido"),
  gtr1: z.number({
    message: "Golos no tempo regulamentar (casa) são obrigatórios",
  }).int().min(0),
  gtr2: z.number({
    message: "Golos no tempo regulamentar (fora) são obrigatórios",
  }).int().min(0),
  gint1: z.number({ message: "Golos ao intervalo (casa) são obrigatórios" })
    .int().min(0),
  gint2: z.number({ message: "Golos ao intervalo (fora) são obrigatórios" })
    .int().min(0),
}).refine((data) => data.equipa1_id !== data.equipa2_id, {
  message: "A equipa da casa não pode ser a mesma que a equipa de fora",
  path: ["equipa2_id"],
}).refine((data) => data.gtr1 >= data.gint1, {
  message:
    "Os golos ao intervalo não podem ser superiores aos golos no tempo regulamentar",
  path: ["gint1"],
}).refine((data) => data.gtr2 >= data.gint2, {
  message:
    "Os golos ao intervalo não podem ser superiores aos golos no tempo regulamentar",
  path: ["gint2"],
});

Deno.test("Unitário > Jogos Schema (Zod) - US 1.5", async (t) => {
  await t.step(
    "Deve aceitar um jogo válido com todos os dados preenchidos",
    () => {
      const result = insertJogoSchema.safeParse({
        data_jogo: "2026-04-20",
        epoca_id: 1,
        pais_id: 1,
        campeonato_id: 1,
        equipa1_id: 1,
        equipa2_id: 2,
        gtr1: 2,
        gtr2: 1,
        gint1: 1,
        gint2: 0,
      });
      assertEquals(result.success, true);
    },
  );

  await t.step("Deve rejeitar formatos de data inválidos", () => {
    const invalidas = ["20-05-2026", "2026/05/20", "2026-13-01", "agora"];
    for (const d of invalidas) {
      const result = insertJogoSchema.safeParse({
        data_jogo: d,
        epoca_id: 1,
        pais_id: 1,
        campeonato_id: 1,
        equipa1_id: 1,
        equipa2_id: 2,
        gtr1: 1,
        gtr2: 0,
        gint1: 0,
        gint2: 0,
      });
      assertEquals(result.success, false, `Devia rejeitar a data: ${d}`);
    }
  });

  await t.step(
    "Deve rejeitar se a equipa1 for igual à equipa2 com a mensagem exata da US 1.5",
    () => {
      const result = insertJogoSchema.safeParse({
        data_jogo: "2026-05-20",
        epoca_id: 1,
        pais_id: 1,
        campeonato_id: 1,
        equipa1_id: 10,
        equipa2_id: 10,
        gtr1: 1,
        gtr2: 0,
        gint1: 0,
        gint2: 0,
      });
      assertEquals(result.success, false);
      if (!result.success) {
        const issue = result.error.issues.find((i) =>
          i.path.includes("equipa2_id")
        );
        assertEquals(
          issue?.message,
          "A equipa da casa não pode ser a mesma que a equipa de fora",
        );
      }
    },
  );

  await t.step(
    "Deve rejeitar se golos forem omitidos ou NULL (Obrigatoriedade US 1.5)",
    () => {
      const result = insertJogoSchema.safeParse({
        data_jogo: "2026-05-20",
        epoca_id: 1,
        pais_id: 1,
        campeonato_id: 1,
        equipa1_id: 1,
        equipa2_id: 2,
      });
      assertEquals(result.success, false);
    },
  );

  await t.step("Deve rejeitar se gtr1 < gint1 ou gtr2 < gint2", () => {
    const result1 = insertJogoSchema.safeParse({
      data_jogo: "2026-05-20",
      epoca_id: 1,
      pais_id: 1,
      campeonato_id: 1,
      equipa1_id: 9,
      equipa2_id: 10,
      gtr1: 1,
      gtr2: 2,
      gint1: 2,
      gint2: 0,
    });
    assertEquals(result1.success, false);

    const result2 = insertJogoSchema.safeParse({
      data_jogo: "2026-05-20",
      epoca_id: 1,
      pais_id: 1,
      campeonato_id: 1,
      equipa1_id: 9,
      equipa2_id: 10,
      gtr1: 2,
      gtr2: 1,
      gint1: 1,
      gint2: 3,
    });
    assertEquals(result2.success, false);
  });
});
