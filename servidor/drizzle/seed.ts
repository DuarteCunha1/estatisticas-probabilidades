import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import { hash } from "@da/bcrypt";
import * as schema from "../src/db/schema.ts";

const connectionString = Deno.env.get("DATABASE_URL");

async function main() {
  const client = new Client({ connectionString });
  await client.connect();
  const db = drizzle(client, { schema });

  const adminEmail = "admin@estatisticasprobabilidades.com";

  const existingAdmins = await db.select().from(schema.utilizadores).where(
    eq(schema.utilizadores.email, adminEmail),
  );

  if (existingAdmins.length === 0) {
    const rawPassword = "admin";
    const hashedPassword = await hash(rawPassword);

    await db.insert(schema.utilizadores).values({
      nome: "ADMIN",
      email: adminEmail,
      password: hashedPassword,
      role: "ADMIN",
    });
    console.log(
      "Utilizador ADMIN criado com sucesso. (Login: admin@estatisticasprobabilidades.com | Pass: admin)",
    );
  } else {
    console.log("O utilizador ADMIN já existe na base de dados.");
  }

  // Seed para a tabela de Épocas
  const existingEpocas = await db.select().from(schema.epocas);
  if (existingEpocas.length === 0) {
    const currentYear = new Date().getFullYear();
    const epocasIniciais = [
      `${currentYear - 1}/${currentYear}`,
      `${currentYear}/${currentYear}`,
      `${currentYear}/${currentYear + 1}`,
    ];

    await db.insert(schema.epocas).values(
      epocasIniciais.map((epoca) => ({ epoca })),
    );

    console.log(
      `Épocas iniciais criadas com sucesso: ${epocasIniciais.join(", ")}`,
    );
  } else {
    console.log("Já existem épocas registadas na base de dados.");
  }

  await client.end();
}

main().catch(console.error);
