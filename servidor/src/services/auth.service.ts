import { db } from "../db/db.ts";
import { utilizadores } from "../db/schema.ts";
import { eq } from "drizzle-orm";
import * as bcrypt from "@da/bcrypt";
import { sign } from "@hono/hono/jwt";

export const login = async (email: string, password: string) => {
  const user = await db.select().from(utilizadores).where(
    eq(utilizadores.email, email),
  ).limit(1);

  if (user.length === 0) {
    return { error: "Credenciais inválidas. Por favor, tente novamente." };
  }

  const passwordMatch = await bcrypt.compare(password, user[0].password);

  if (!passwordMatch) {
    return { error: "Credenciais inválidas. Por favor, tente novamente." };
  }

  const payload = {
    sub: user[0].id,
    role: user[0].role,
    exp: Math.floor(Date.now() / 1000) + 60 * 60, // 1 hour
  };

  const secret = Deno.env.get("JWT_SECRET") || "your-secret-key";
  const token = await sign(payload, secret, "HS256");

  return { id: user[0].id, token, nome: user[0].nome, role: user[0].role };
};
