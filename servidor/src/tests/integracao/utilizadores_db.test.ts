import { assertRejects } from "@std/assert";
import { db } from "../../db/db.ts";
import { utilizadores } from "../../db/schema.ts";
import { sql } from "drizzle-orm";

async function cleanAll() {
  await db.execute(
    sql`TRUNCATE TABLE ${utilizadores} RESTART IDENTITY CASCADE`,
  );
}

Deno.test("Integração > Tabela Utilizadores (Regras de Limpeza)", async (t) => {
  try {
    await t.step(
      "Deve rejeitar inserção de nome com espaços duplos",
      async () => {
        await cleanAll();
        await assertRejects(
          async () => {
            await db.insert(utilizadores).values({
              nome: "João  Silva",
              email: "joao.sujo@teste.com",
              password:
                "hash_seguro_com_mais_de_quarenta_caracteres_pelo_menos",
            });
          },
          Error,
          "nome_limpo_check",
        );
      },
    );

    await t.step(
      "Deve rejeitar nome com espaços no início e no fim",
      async () => {
        await assertRejects(
          async () => {
            await db.insert(utilizadores).values({
              nome: " Admin ",
              email: "admin.sujo@teste.com",
              password:
                "hash_seguro_com_mais_de_quarenta_caracteres_pelo_menos",
            });
          },
          Error,
          "nome_limpo_check",
        );
      },
    );

    await t.step(
      "Deve rejeitar emails duplicados ignorando maiúsculas/minúsculas",
      async () => {
        await cleanAll();
        const emailOriginal = "Admin@Exemplo.com";
        const emailDuplicado = "admin@exemplo.com";

        await db.insert(utilizadores).values({
          nome: "Admin Um",
          email: emailOriginal,
          password: "A".repeat(60),
        });

        await assertRejects(
          async () => {
            await db.insert(utilizadores).values({
              nome: "Admin Dois",
              email: emailDuplicado,
              password: "B".repeat(60),
            });
          },
          Error,
          "utilizadores_email_unique_idx",
        );
      },
    );
  } finally {
    await cleanAll();
  }
});
