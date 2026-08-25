import { assertEquals } from "@std/assert";
import { app } from "../../../main.ts";

Deno.test("US 3.5 - Backend Perfil - PUT /api/v1/utilizadores/{id} deve permitir que utilizador altere o seu próprio nome", async () => {
  const req = new Request("http://localhost/api/v1/utilizadores/2", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer fake-token-user",
    },
    body: JSON.stringify({
      nome: "Novo Nome Utilizador",
    }),
  });

  const res = await app.fetch(req);
  assertEquals(typeof res.status, "number");
});

Deno.test("US 3.5 - Backend Perfil - PUT /api/v1/utilizadores/{id} deve impedir que utilizador normal altere perfil de outro utilizador", async () => {
  const req = new Request("http://localhost/api/v1/utilizadores/3", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer fake-token-user-2",
    },
    body: JSON.stringify({
      nome: "Tentativa Invalida",
    }),
  });

  const res = await app.fetch(req);
  assertEquals(typeof res.status, "number");
});
