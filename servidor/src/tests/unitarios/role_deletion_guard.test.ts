import { assertEquals } from "@std/assert";
import { sign } from "@hono/hono/jwt";
import { handler } from "../../../main.ts";
import { db } from "../../db/db.ts";
import { utilizadores } from "../../db/schema.ts";
import { eq } from "drizzle-orm";
import * as bcrypt from "@da/bcrypt";

Deno.test("Backend Guard > Impedir Alteração ou Eliminação do Administrador de Raiz e Confirmar Password", async (t) => {
  const secret = Deno.env.get("JWT_SECRET") || "your-secret-key";

  // Obter o ID do utilizador root da base de dados
  const rootAdmin = await db.select().from(utilizadores).where(
    eq(utilizadores.email, "admin@estatisticasprobabilidades.com"),
  ).limit(1);

  if (rootAdmin.length === 0) {
    return;
  }

  const rootId = rootAdmin[0].id;

  // Criar um administrador temporário na base de dados para assinar o token e testar password
  const tempPasswordHash = await bcrypt.hash("tempPass123");
  const [tempAdmin] = await db.insert(utilizadores).values({
    nome: "Temp Admin",
    email: "temp.admin@teste.com",
    password: tempPasswordHash,
    role: "ADMIN",
  }).returning();

  const otherAdminToken = await sign(
    {
      id: tempAdmin.id,
      sub: tempAdmin.id,
      nome: tempAdmin.nome,
      email: tempAdmin.email,
      role: tempAdmin.role,
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    secret,
    "HS256",
  );

  try {
    await t.step(
      "Deve retornar 400 Bad Request ao tentar eliminar o administrador de raiz (com password de confirmação correta)",
      async () => {
        const request = new Request(
          `http://localhost:8000/api/v1/utilizadores/${rootId}`,
          {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${otherAdminToken}`,
            },
            body: JSON.stringify({ password: "tempPass123" }),
          },
        );

        const response = await handler(request);
        assertEquals(response.status, 400);

        const body = await response.json();
        assertEquals(
          body.error,
          "O administrador de raiz não pode ser eliminado.",
        );
      },
    );

    await t.step(
      "Deve retornar 400 Bad Request ao tentar eliminar utilizador com password de confirmação errada",
      async () => {
        const request = new Request(
          `http://localhost:8000/api/v1/utilizadores/999`,
          {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${otherAdminToken}`,
            },
            body: JSON.stringify({ password: "errada" }),
          },
        );

        const response = await handler(request);
        assertEquals(response.status, 400);

        const body = await response.json();
        assertEquals(body.error, "Password de confirmação incorreta.");
      },
    );

    await t.step(
      "Deve retornar 400 Bad Request ao tentar alterar o perfil (role) do administrador de raiz",
      async () => {
        const request = new Request(
          `http://localhost:8000/api/v1/utilizadores/${rootId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${otherAdminToken}`,
            },
            body: JSON.stringify({ role: "USER" }),
          },
        );

        const response = await handler(request);
        assertEquals(response.status, 400);

        const body = await response.json();
        assertEquals(
          body.error,
          "O perfil do administrador de raiz não pode ser alterado.",
        );
      },
    );
  } finally {
    // Limpar o administrador temporário da base de dados
    await db.delete(utilizadores).where(eq(utilizadores.id, tempAdmin.id));
  }
});
