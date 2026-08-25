import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import {
  createUtilizador,
  deleteUtilizador,
  getAllUtilizadores,
  updateUtilizador,
  verifyUserPassword,
} from "../services/utilizador.service.ts";
import { adminOnly, authMiddleware } from "../middlewares/auth.middleware.ts";

export const UtilizadorSchema = z.object({
  id: z.number().int().positive().openapi({ example: 1 }),
  nome: z.string().openapi({ example: "Administrador" }),
  email: z.string().email().openapi({ example: "admin@dominio.com" }),
  role: z.enum(["ADMIN", "USER"]).openapi({ example: "ADMIN" }),
  criado_em: z.string().or(z.date()),
  atualizado_em: z.string().or(z.date()),
}).openapi("Utilizador");

const UtilizadorCreateSchema = z.object({
  nome: z.string()
    .trim()
    .min(3, "O nome deve ter pelo menos 3 caracteres")
    .regex(/^[^\s]+(\s+[^\s]+)*$/, "O nome não pode ter espaços a mais")
    .openapi({ example: "Novo Utilizador" }),
  email: z.string()
    .email("Email inválido")
    .toLowerCase()
    .openapi({ example: "user@dominio.com" }),
  password: z.string()
    .min(8, "A password deve ter no mínimo 8 caracteres")
    .openapi({ example: "P@ssw0rdSecreta" }),
}).openapi("UtilizadorCreate");

const UtilizadorUpdateSchema = z.object({
  nome: z.string()
    .trim()
    .min(3, "O nome deve ter pelo menos 3 caracteres")
    .regex(/^[^\s]+(\s+[^\s]+)*$/, "O nome não pode ter espaços a mais")
    .openapi({ example: "Nome Atualizado" })
    .optional(),
  email: z.string().email("Email inválido").toLowerCase().openapi({
    example: "novoemail@dominio.com",
  }).optional(),
  role: z.enum(["ADMIN", "USER"]).openapi({ example: "USER" }).optional(),
  currentPassword: z.string().optional(),
  password: z.string().min(
    8,
    "A palavra-passe deve ter pelo menos 8 caracteres",
  ).optional(),
}).openapi("UtilizadorUpdate");

const ParamsSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).openapi({
    param: { name: "id", in: "path" },
    example: 1,
  }),
});

const ErrorSchema = z.object({
  error: z.string(),
}).openapi("ErrorResponse");

const DeleteConfirmSchema = z.object({
  password: z.string().openapi({ example: "admin" }),
}).openapi("DeleteConfirm");

const getUtilizadoresRoute = createRoute({
  method: "get",
  path: "/",
  summary: "Obter todos os utilizadores",
  description: "Requer autenticação de Administrador.",
  security: [{ Bearer: [] }],
  responses: {
    200: {
      description: "Lista de utilizadores.",
      content: { "application/json": { schema: z.array(UtilizadorSchema) } },
    },
  },
  tags: ["Utilizadores"],
});

const postUtilizadorRoute = createRoute({
  method: "post",
  path: "/",
  summary: "Criar novo utilizador (Admin)",
  description: "Requer autenticação de Administrador.",
  security: [{ Bearer: [] }],
  request: {
    body: {
      content: { "application/json": { schema: UtilizadorCreateSchema } },
    },
  },
  responses: {
    201: {
      description: "Utilizador criado com sucesso.",
      content: { "application/json": { schema: UtilizadorSchema } },
    },
    409: {
      description: "Email já registado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados inválidos.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Utilizadores"],
});

const putUtilizadorRoute = createRoute({
  method: "put",
  path: "/{id}",
  summary: "Atualizar utilizador (Admin ou Próprio Utilizador)",
  description: "Requer autenticação.",
  security: [{ Bearer: [] }],
  request: {
    params: ParamsSchema,
    body: {
      content: { "application/json": { schema: UtilizadorUpdateSchema } },
    },
  },
  responses: {
    200: {
      description: "Utilizador atualizado.",
      content: { "application/json": { schema: UtilizadorSchema } },
    },
    400: {
      description: "Operação inválida ou password incorreta.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    401: {
      description: "Não autorizado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    403: {
      description: "Sem permissão.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "Utilizador não encontrado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    409: {
      description: "Email já registado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados inválidos.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Utilizadores"],
});

const deleteUtilizadorRoute = createRoute({
  method: "delete",
  path: "/{id}",
  summary: "Remover utilizador (Admin ou Próprio Utilizador)",
  description: "Requer autenticação e confirmação de palavra-passe.",
  security: [{ Bearer: [] }],
  request: {
    params: ParamsSchema,
    body: {
      content: { "application/json": { schema: DeleteConfirmSchema } },
    },
  },
  responses: {
    200: {
      description: "Utilizador removido.",
      content: {
        "application/json": { schema: z.object({ message: z.string() }) },
      },
    },
    400: {
      description: "Confirmação inválida ou auto-eliminação de raiz impedida.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    403: {
      description: "Sem permissão.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    401: {
      description: "Não autorizado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
    404: {
      description: "Utilizador não encontrado.",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Utilizadores"],
});

const utilizadoresRouter = new OpenAPIHono();
utilizadoresRouter.use("*", authMiddleware);

const adminRoutes = new OpenAPIHono();
adminRoutes.use("*", adminOnly);

adminRoutes.openapi(getUtilizadoresRoute, async (c) => {
  const result = await getAllUtilizadores();
  return c.json(result);
});

adminRoutes.openapi(postUtilizadorRoute, async (c) => {
  const payload = c.req.valid("json");
  const result = await createUtilizador(payload);

  if ("error" in result) {
    const errorMsg = String(result.error);
    if (errorMsg.includes("já está registado")) {
      return c.json({ error: errorMsg }, 409);
    }
    return c.json({ error: errorMsg }, 422);
  }

  return c.json(result, 201);
});

// Rotas reutilizadas de PUT /{id} e DELETE /{id} acessíveis por utilizadores autenticados (com verificação de autorização)
utilizadoresRouter.openapi(putUtilizadorRoute, async (c) => {
  const { id } = c.req.valid("param");
  const payload = c.req.valid("json");

  const jwtPayload = (c.get as (
    key: string,
  ) =>
    | { id?: number | string; sub?: number | string; role?: string }
    | undefined)(
      "jwtPayload",
    );
  if (!jwtPayload) {
    return c.json({ error: "Não autorizado." }, 401);
  }

  const requesterId = Number(jwtPayload.id ?? jwtPayload.sub);
  const requesterRole = jwtPayload.role;

  if (requesterRole !== "ADMIN" && requesterId !== id) {
    return c.json({
      error: "Sem permissão para alterar o perfil de outro utilizador.",
    }, 403);
  }

  if (requesterRole !== "ADMIN") {
    delete payload.role;
  }

  if (payload.password) {
    if (
      payload.password.length < 8 || !/[a-zA-Z]/.test(payload.password) ||
      !/[0-9]/.test(payload.password)
    ) {
      return c.json({
        error:
          "A nova palavra-passe deve ter pelo menos 8 caracteres e conter letras e números.",
      }, 422);
    }
    if (payload.currentPassword) {
      const isPasswordValid = await verifyUserPassword(
        id,
        payload.currentPassword,
      );
      if (!isPasswordValid) {
        return c.json({ error: "Palavra-passe atual incorreta." }, 400);
      }
    }
  }

  const result = await updateUtilizador(id, payload);

  if ("error" in result) {
    const errorMsg = String(result.error);
    if (errorMsg === "Utilizador não encontrado") {
      return c.json({ error: errorMsg }, 404);
    }
    if (errorMsg.includes("administrador de raiz")) {
      return c.json({ error: errorMsg }, 400);
    }
    if (errorMsg.includes("já está registado")) {
      return c.json({ error: errorMsg }, 409);
    }
    return c.json({ error: errorMsg }, 422);
  }

  return c.json(result, 200);
});

utilizadoresRouter.openapi(deleteUtilizadorRoute, async (c) => {
  const { id } = c.req.valid("param");
  const { password } = c.req.valid("json");

  const jwtPayload = (c.get as (
    key: string,
  ) =>
    | { id?: number | string; sub?: number | string; role?: string }
    | undefined)(
      "jwtPayload",
    );
  if (!jwtPayload) {
    return c.json({ error: "Não autorizado." }, 401);
  }

  const requesterId = Number(jwtPayload.id ?? jwtPayload.sub);
  const requesterRole = jwtPayload.role;

  if (requesterRole !== "ADMIN" && requesterId !== id) {
    return c.json({
      error: "Sem permissão para eliminar a conta de outro utilizador.",
    }, 403);
  }

  const isPasswordValid = await verifyUserPassword(requesterId, password);
  if (!isPasswordValid) {
    return c.json({ error: "Palavra-passe de confirmação incorreta." }, 400);
  }

  const result = await deleteUtilizador(id);

  if ("error" in result) {
    const errorMsg = String(result.error);
    if (errorMsg.includes("administrador de raiz")) {
      return c.json({ error: errorMsg }, 400);
    }
    return c.json({ error: errorMsg }, 404);
  }

  return c.json(result, 200);
});

utilizadoresRouter.route("/", adminRoutes);

export default utilizadoresRouter;
