import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  timestamp,
  unique,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const epocas = pgTable("epocas", {
  id: serial("id").primaryKey(),
  epoca: varchar("epoca", { length: 9 }).notNull().unique(),
}, (table) => [
  check(
    "epoca_custom_check",
    sql`${table.epoca} ~ '^[0-9]{4}/[0-9]{4}$' AND (
      split_part(${table.epoca}, '/', 2)::integer = split_part(${table.epoca}, '/', 1)::integer + 1
      OR
      split_part(${table.epoca}, '/', 2)::integer = split_part(${table.epoca}, '/', 1)::integer
      )`,
  ),
]);

export const paises = pgTable("paises", {
  id: serial("id").primaryKey(),
  pais: varchar("pais", { length: 255 }).notNull().unique(),
}, (table) => [
  check(
    "pais_format_check",
    sql`${table.pais} = lower(trim(${table.pais})) AND ${table.pais} ~ '^[a-zà-ÿ]+( [a-zà-ÿ]+)*$'`,
  ),
]);

export const campeonatos = pgTable("campeonatos", {
  id: serial("id").primaryKey(),
  campeonato: varchar("campeonato", { length: 255 }).notNull(),
  pais_id: integer("pais_id").notNull().references(() => paises.id, {
    onDelete: "restrict",
  }),
}, (table) => [
  unique("campeonato_pais_unique").on(table.campeonato, table.pais_id),
  check(
    "campeonato_format_check",
    sql`${table.campeonato} = lower(trim(${table.campeonato})) AND ${table.campeonato} ~ '^[a-zà-ÿ0-9.\\-]+( [a-zà-ÿ0-9.\\-]+)*$'`,
  ),
]);

export const equipas = pgTable("equipas", {
  id: serial("id").primaryKey(),
  equipa: varchar("equipa", { length: 255 }).notNull(),
  campeonato_id: integer("campeonato_id").notNull().references(
    () => campeonatos.id,
    { onDelete: "restrict" },
  ),
  ativo: boolean("ativo").default(true).notNull(),
}, (table) => [
  unique("equipa_campeonato_unique").on(table.equipa, table.campeonato_id),
  check(
    "equipa_format_check",
    sql`${table.equipa} = lower(trim(${table.equipa})) AND ${table.equipa} ~ '^[a-zà-ÿ0-9.\\-]+( [a-zà-ÿ0-9.\\-]+)*$'`,
  ),
]);

export const jogos = pgTable("jogos", {
  id: serial("id").primaryKey(),
  data_jogo: date("data_jogo").notNull(),
  epoca_id: integer("epoca_id").notNull().references(() => epocas.id, {
    onDelete: "restrict",
  }),
  pais_id: integer("pais_id").notNull().references(() => paises.id, {
    onDelete: "restrict",
  }),
  campeonato_id: integer("campeonato_id").notNull().references(
    () => campeonatos.id,
    { onDelete: "restrict" },
  ),
  equipa1_id: integer("equipa1_id").notNull().references(() => equipas.id, {
    onDelete: "restrict",
  }),
  equipa2_id: integer("equipa2_id").notNull().references(() => equipas.id, {
    onDelete: "restrict",
  }),
  gtr1: integer("gtr1"),
  gtr2: integer("gtr2"),
  gint1: integer("gint1"),
  gint2: integer("gint2"),
}, (table) => [
  unique("jogo_unico_unique").on(
    table.data_jogo,
    table.campeonato_id,
    table.equipa1_id,
    table.equipa2_id,
  ),
  check(
    "equipas_diferentes_check",
    sql`${table.equipa1_id} <> ${table.equipa2_id}`,
  ),
  check(
    "campos_golos_completos_check",
    sql`
        (${table.gtr1} IS NULL) = (${table.gtr2} IS NULL) AND
        (${table.gtr1} IS NULL) = (${table.gint1} IS NULL) AND
        (${table.gtr1} IS NULL) = (${table.gint2} IS NULL)`,
  ),
  check(
    "golos_validos_check",
    sql`
        ${table.gtr1} >= 0 AND
        ${table.gtr2} >= 0 AND
        ${table.gint1} >= 0 AND
        ${table.gint2} >= 0`,
  ),
  check(
    "progressao_golos_check",
    sql`
        (${table.gtr1} IS NULL OR ${table.gtr1} >= ${table.gint1}) AND 
        (${table.gtr2} IS NULL OR ${table.gtr2} >= ${table.gint2})`,
  ),
  index("jogos_data_idx").on(table.data_jogo),
  index("jogos_campeonato_epoca_idx").on(table.campeonato_id, table.epoca_id),
  index("jogos_equipa1_idx").on(table.equipa1_id),
  index("jogos_equipa2_idx").on(table.equipa2_id),
]);

export const roleEnum = pgEnum("role", ["ADMIN", "USER"]);

export const utilizadores = pgTable("utilizadores", {
  id: serial("id").primaryKey(),
  nome: varchar("nome", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  password: varchar("password", { length: 255 }).notNull(),
  role: roleEnum("role").default("USER").notNull(),
  tentativas_falhadas: integer("tentativas_falhadas").default(0).notNull(),
  bloqueado_ate: timestamp("bloqueado_ate"),
  ultimo_login: timestamp("ultimo_login"),
  criado_em: timestamp("criado_em").defaultNow().notNull(),
  atualizado_em: timestamp("atualizado_em").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("utilizadores_email_unique_idx").on(sql`lower(${table.email})`),
  check(
    "email_valido_check",
    sql`${table.email} ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$'`,
  ),
  check("email_sem_espacos_check", sql`position(' ' in ${table.email}) = 0`),
  check("nome_minimo_check", sql`length(trim(${table.nome})) >= 3`),
  check(
    "nome_limpo_check",
    sql`${table.nome} = trim(regexp_replace(${table.nome}, '\\s+', ' ', 'g'))
      AND ${table.nome} !~ '(^\\s|\\s$|\\s\\s)'
    `,
  ),
  check("password_segura_check", sql`length(${table.password}) >= 40`),
  check("tentativas_positivas_check", sql`${table.tentativas_falhadas} >= 0`),
]);
