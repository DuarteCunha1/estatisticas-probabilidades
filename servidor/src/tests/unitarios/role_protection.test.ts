import { assertEquals } from "@std/assert";
import { sign } from "@hono/hono/jwt";
import { handler } from "../../../main.ts";

Deno.test("Backend Guard > Restrição de Role", async (t) => {
  const secret = Deno.env.get("JWT_SECRET") || "your-secret-key";

  const userToken = await sign(
    {
      id: 1,
      nome: "Utilizador Teste",
      email: "user@teste.com",
      role: "USER",
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    secret,
    "HS256",
  );

  await t.step(
    "Deve rejeitar pedido POST para /api/v1/paises com 403 Forbidden para utilizadores com role USER",
    async () => {
      const request = new Request("http://localhost:8000/api/v1/paises", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${userToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pais: "portugal" }),
      });

      const response = await handler(request);
      assertEquals(response.status, 403);

      const body = await response.json();
      assertEquals(body.error, "Acesso negado");
    },
  );

  await t.step(
    "Deve rejeitar pedido DELETE para /api/v1/campeonatos/:id com 403 Forbidden para utilizadores com role USER",
    async () => {
      const request = new Request(
        "http://localhost:8000/api/v1/campeonatos/1",
        {
          method: "DELETE",
          headers: {
            "Authorization": `Bearer ${userToken}`,
          },
        },
      );

      const response = await handler(request);
      assertEquals(response.status, 403);

      const body = await response.json();
      assertEquals(body.error, "Acesso negado");
    },
  );

  await t.step(
    "Deve permitir acesso e não barrar com 403 se o utilizador possuir a role ADMIN",
    async () => {
      const adminToken = await sign(
        {
          id: 2,
          nome: "Admin Teste",
          email: "admin@teste.com",
          role: "ADMIN",
          exp: Math.floor(Date.now() / 1000) + 3600,
        },
        secret,
        "HS256",
      );

      const request = new Request("http://localhost:8000/api/v1/paises", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pais: "" }),
      });

      const response = await handler(request);
      assertEquals(response.status !== 403, true);
    },
  );
});
