import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { login } from "../services/auth.service.ts";
import { createUtilizador } from "../services/utilizador.service.ts";
import { UtilizadorSchema } from "./utilizadores.ts";

const LoginSchema = z.object({
  email: z.string().email("Email inválido").toLowerCase(),
  password: z.string().min(1, "A password é obrigatória"),
}).openapi("Login");

const RegisterSchema = z.object({
  nome: z.string().trim().min(3, "O nome deve ter pelo menos 3 caracteres"),
  email: z.string().email("Email inválido").toLowerCase(),
  password: z.string().min(8, "A password deve ter no mínimo 8 caracteres"),
  password_confirmation: z.string(),
}).refine((data) => data.password === data.password_confirmation, {
  message: "As passwords não coincidem",
  path: ["password_confirmation"],
}).openapi("Register");

const TokenSchema = z.object({
  id: z.number().int().positive().openapi({ example: 1 }),
  token: z.string().openapi({
    example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  }),
  nome: z.string().openapi({ example: "Utilizador Exemplo" }),
  role: z.enum(["ADMIN", "USER"]).openapi({ example: "USER" }),
}).openapi("Token");

const ErrorSchema = z.object({
  error: z.string(),
}).openapi("ErrorResponse");

const loginRoute = createRoute({
  method: "post",
  path: "/login",
  summary: "Autenticar utilizador",
  request: {
    body: { content: { "application/json": { schema: LoginSchema } } },
  },
  responses: {
    200: {
      description: "Login bem-sucedido, retorna token JWT",
      content: { "application/json": { schema: TokenSchema } },
    },
    401: {
      description: "Credenciais inválidas",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Autenticação"],
});

const registerRoute = createRoute({
  method: "post",
  path: "/register",
  summary: "Registar novo utilizador",
  request: {
    body: { content: { "application/json": { schema: RegisterSchema } } },
  },
  responses: {
    201: {
      description: "Utilizador registado com sucesso",
      content: { "application/json": { schema: UtilizadorSchema } },
    },
    409: {
      description: "Email já registado",
      content: { "application/json": { schema: ErrorSchema } },
    },
    422: {
      description: "Dados inválidos (passwords não coincidem, etc.)",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
  tags: ["Autenticação"],
});

const authRouter = new OpenAPIHono();

authRouter.openapi(loginRoute, async (c) => {
  const { email, password } = c.req.valid("json");
  const result = await login(email, password);

  if ("error" in result) {
    return c.json({ error: String(result.error) }, 401);
  }

  const authData = result as {
    id: number;
    token: string;
    nome: string;
    role: "ADMIN" | "USER";
  };

  return c.json({
    id: authData.id,
    token: authData.token,
    nome: authData.nome,
    role: authData.role,
  }, 200);
});

authRouter.openapi(registerRoute, async (c) => {
  const { nome, email, password } = c.req.valid("json");
  const result = await createUtilizador({ nome, email, password });

  if ("error" in result) {
    const errorMsg = String(result.error);
    if (errorMsg.includes("se encontra associado a uma conta")) {
      return c.json({ error: errorMsg }, 409);
    }
    return c.json({ error: errorMsg }, 422);
  }

  return c.json(result, 201);
});

export default authRouter;
