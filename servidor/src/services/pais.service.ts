import { db } from "../db/db.ts";
import { campeonatos, jogos, paises } from "../db/schema.ts";
import { asc, count, eq } from "drizzle-orm";

/**
 * Obtém todos os países da base de dados, ordenados por ordem alfabética.
 * @returns {Promise<paises[]>} Uma promessa que resolve para um array de objetos de país.
 */
export const getAllPaises = async () => {
  return await db.select({
    id: paises.id,
    pais: paises.pais,
  }).from(paises).orderBy(asc(paises.pais));
};

/**
 * Procura um país específico pelo seu "ID".
 * @param {number} id - O "ID" do país a ser procurado.
 * @returns {Promise<paises | undefined>} Uma promessa que resolve para o objeto do país, ou undefined se não for encontrado.
 */
export const getPaisById = async (id: number) => {
  const [pais] = await db.select().from(paises).where(eq(paises.id, id)).limit(
    1,
  );
  return pais;
};

/**
 * Cria um país na base de dados.
 * @param {string} pais - O nome do novo país.
 * @returns {Promise<paises | { error: string }>} O objeto do país criado ou um erro se já existir.
 */
export const createPais = async (pais: string) => {
  try {
    const [newPais] = await db.insert(paises).values({ pais }).returning();
    return newPais;
  } catch (err) {
    if (err instanceof Error && "code" in err && err.code === "23505") {
      return { error: "País já existe" };
    }
  }
};

/**
 * Atualiza um país existente.
 * @param {number} id - O "ID" do país a ser atualizado.
 * @param {string} pais - O novo nome para o país.
 * @returns {Promise<paises | { error: string }>} O objeto do país atualizado ou um erro se não for encontrado ou o nome já existir.
 */
export const updatePais = async (id: number, pais: string) => {
  try {
    const [updatedPais] = await db.update(paises).set({ pais }).where(
      eq(paises.id, id),
    ).returning();
    if (!updatedPais) {
      return { error: "País não encontrado" };
    }
    return updatedPais;
  } catch (err) {
    if (err instanceof Error && "code" in err && err.code === "23505") {
      return { error: "País já existe" };
    }
    if (err instanceof Error && "code" in err && err.code === "23514") {
      return { error: "País a inserir não é válido" };
    }
    throw err;
  }
};

/**
 * Remove um país da base de dados.
 * @param {number} id - O "ID" do país a ser removido.
 * @returns {Promise<{ message: string } | { error: string }>} Uma mensagem de sucesso ou um erro se o país não for encontrado ou tiver dependências.
 */
export const deletePais = async (id: number) => {
  const existingPais = await getPaisById(id);
  if (!existingPais) {
    return { error: "País não encontrado" };
  }

  const [dependencies] = await db.select({
    campeonatosCount: count(campeonatos.id),
    jogosCount: count(jogos.id),
  }).from(paises)
    .leftJoin(campeonatos, eq(paises.id, campeonatos.pais_id))
    .leftJoin(jogos, eq(paises.id, jogos.pais_id))
    .where(eq(paises.id, id))
    .groupBy(paises.id);

  if (
    dependencies &&
    (dependencies.campeonatosCount > 0 || dependencies.jogosCount > 0)
  ) {
    return {
      error:
        "Não é possível apagar um país com campeonatos ou jogos associados",
    };
  }

  await db.delete(paises).where(eq(paises.id, id));
  return { message: "País eliminado com sucesso" };
};
