import { assertEquals } from "@std/assert";
import { handler } from "./main.ts";

Deno.test("handler retorna a mensagem correta na raiz", async () => {
  const request = new Request("http://localhost:8000/");
  const response = await handler(request);

  assertEquals(response.status, 200);
  const text = await response.text();
  assertEquals(text, "Olá do servidor Deno com Hono! 🚀");
});
