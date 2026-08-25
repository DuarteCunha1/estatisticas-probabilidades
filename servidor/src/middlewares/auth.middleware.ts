import { createMiddleware } from "@hono/hono/factory";
import { verify } from "@hono/hono/jwt";

export const authMiddleware = createMiddleware(async (c, next) => {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return c.json({ error: "Acesso não autorizado" }, 401);
  }

  const token = authHeader.split(" ")[1];

  try {
    const secret = Deno.env.get("JWT_SECRET") || "your-secret-key";
    const payload = await verify(token, secret, "HS256");
    c.set("jwtPayload", payload);
    await next();
  } catch (_error) {
    return c.json({ error: "Token inválido" }, 401);
  }
});

export const adminOnly = createMiddleware(async (c, next) => {
  const payload = c.get("jwtPayload");

  if (!payload || payload.role !== "ADMIN") {
    return c.json({ error: "Acesso negado" }, 403);
  }

  await next();
});
