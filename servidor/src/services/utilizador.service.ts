import { db } from "../db/db.ts";
import { utilizadores } from "../db/schema.ts";
import { desc, eq } from "drizzle-orm";
import * as bcrypt from "@da/bcrypt";

export const getAllUtilizadores = async () => {
  const users = await db.select({
    id: utilizadores.id,
    nome: utilizadores.nome,
    email: utilizadores.email,
    role: utilizadores.role,
    criado_em: utilizadores.criado_em,
    atualizado_em: utilizadores.atualizado_em,
  }).from(utilizadores).orderBy(desc(utilizadores.criado_em));
  return users;
};

export const getUtilizadorById = async (id: number) => {
  const result = await db.select().from(utilizadores).where(
    eq(utilizadores.id, id),
  ).limit(1);
  return result[0];
};

type CreateUtilizadorPayload = {
  nome: string;
  email: string;
  password: string;
};

export const createUtilizador = async (payload: CreateUtilizadorPayload) => {
  const { nome, email, password } = payload;
  const hashedPassword = await bcrypt.hash(password);
  try {
    const [newUser] = await db
      .insert(utilizadores)
      .values({
        nome,
        email,
        password: hashedPassword,
      })
      .returning();

    const { password: _password, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
  } catch (err) {
    if (err instanceof Error && "code" in err) {
      if (err.code === "23505") {
        return { error: "Este email já se encontra associado a uma conta" };
      }
      if (err.code === "23514") {
        return {
          error:
            "Dados inválidos de acordo com as regras do sistema (formato de email, tamanho da password, etc.)",
        };
      }
    }
    throw err;
  }
};

type UpdateUtilizadorPayload = {
  nome?: string;
  email?: string;
  password?: string;
  role?: "ADMIN" | "USER";
};

export const updateUtilizador = async (
  id: number,
  payload: UpdateUtilizadorPayload,
) => {
  const existingUser = await getUtilizadorById(id);
  if (!existingUser) {
    return { error: "Utilizador não encontrado" };
  }

  if (
    existingUser.email === "admin@estatisticasprobabilidades.com" &&
    payload.role !== undefined &&
    payload.role !== "ADMIN"
  ) {
    return {
      error: "O perfil do administrador de raiz não pode ser alterado.",
    };
  }

  const updateData: Record<string, string | Date> = {
    atualizado_em: new Date(),
  };

  if (payload.nome !== undefined) updateData.nome = payload.nome;
  if (payload.email !== undefined) updateData.email = payload.email;
  if (payload.role !== undefined) updateData.role = payload.role;

  if (payload.password) {
    updateData.password = await bcrypt.hash(payload.password);
  }

  try {
    const [updatedUser] = await db
      .update(utilizadores)
      .set(updateData)
      .where(eq(utilizadores.id, id))
      .returning({
        id: utilizadores.id,
        nome: utilizadores.nome,
        email: utilizadores.email,
        role: utilizadores.role,
        criado_em: utilizadores.criado_em,
        atualizado_em: utilizadores.atualizado_em,
      });

    return updatedUser;
  } catch (err) {
    if (err instanceof Error && "code" in err) {
      if (err.code === "23505") {
        return { error: "Este email já está registado" };
      }
      if (err.code === "23514") {
        return { error: "Dados inválidos de acordo com as regras do sistema" };
      }
    }
    throw err;
  }
};

export const verifyUserPassword = async (
  id: number,
  passwordCheck: string,
): Promise<boolean> => {
  const user = await getUtilizadorById(id);
  if (!user) return false;
  return await bcrypt.compare(passwordCheck, user.password);
};

export const deleteUtilizador = async (id: number) => {
  const existingUser = await getUtilizadorById(id);
  if (!existingUser) {
    return { error: "Utilizador não encontrado" };
  }

  if (existingUser.email === "admin@estatisticasprobabilidades.com") {
    return { error: "O administrador de raiz não pode ser eliminado." };
  }

  await db.delete(utilizadores).where(eq(utilizadores.id, id));
  return { message: "Utilizador removido com sucesso" };
};
