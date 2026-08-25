import { count, desc, eq } from "drizzle-orm";
import { db } from "../db/db.ts";
import { epocas, jogos } from "../db/schema.ts";

/**
 * Obtém todas as épocas da base de dados, ordenadas por ordem decrescente.
 * @returns {Promise<epoca[]>} Uma promessa que resolve para um array de objetos de época.
 */
export const getAllEpocas = async () => {
  return await db.select().from(epocas).orderBy(desc(epocas.epoca));
};

/**
 * Procura uma época específica pelo seu "ID".
 * @param {number} id - O "ID" da época a ser procurada.
 * @returns {Promise<epoca | undefined>} Uma promessa que resolve para o objeto da época, ou undefined se não for encontrada.
 */
export const getEpocaById = async (id: number) => {
  const [epoca] = await db.select().from(epocas).where(eq(epocas.id, id)).limit(
    1,
  );
  return epoca;
};

/**
 * Cria uma época na base de dados.
 * Caso já exista essa época, retorna um erro.
 * @param epoca
 * @returns {Promise<epoca | { error: string }>} Uma promessa que resolve para o objeto da época criada, ou um objeto de erro em caso de falha (já existente).
 */
export const createEpoca = async (epoca: string) => {
  const existingEpoca = await db.select().from(epocas).where(
    eq(epocas.epoca, epoca),
  ).limit(1);

  if (existingEpoca.length > 0) {
    return { error: "Época já existe" };
  }

  const newEpoca = await db.insert(epocas).values({ epoca: epoca })
    .returning();

  return newEpoca[0];
};

/**
 * Atualiza uma época existente.
 * @param {number} id - O "ID" da época a ser atualizada.
 * @param {string} epoca - A nova descrição para a época.
 * @returns {Promise<epoca | { error: string }>} Uma promessa que resolve para o objeto da época atualizada, ou um objeto de erro em caso de falha (não encontrada, já existe).
 */
export const updateEpoca = async (id: number, epoca: string) => {
  const existingEpocaWithId = await getEpocaById(id);
  if (!existingEpocaWithId) {
    return { error: "Época não encontrada" };
  }

  const existingEpocaWithSameName = await db.select().from(epocas).where(
    eq(epocas.epoca, epoca),
  ).limit(1);

  if (
    existingEpocaWithSameName.length > 0 &&
    existingEpocaWithSameName[0].id !== id
  ) {
    return { error: "Época já existe" };
  }

  const updatedEpoca = await db.update(epocas).set({ epoca }).where(
    eq(epocas.id, id),
  ).returning();

  return updatedEpoca[0];
};

/**
 * Remove uma época da base de dados.
 * Verifica se a época existe e se não tem jogos associados antes de a remover.
 * @param {number} id - O "ID" da época a ser removida.
 * @returns {Promise<{ message: string } | { error: string }>} Uma promessa que resolve para uma mensagem de sucesso, ou um objeto de erro se a época não for encontrada ou tiver dependências.
 */
export const deleteEpoca = async (id: number) => {
  const existingEpoca = await getEpocaById(id);
  if (!existingEpoca) {
    return { error: "Época não encontrada" };
  }

  const gameCountResult = await db.select({ count: count() }).from(jogos).where(
    eq(jogos.epoca_id, id),
  );
  const gameCount = gameCountResult[0].count;

  if (gameCount > 0) {
    return { error: "Não é possível apagar uma época com jogos associados" };
  }

  await db.delete(epocas).where(eq(epocas.id, id));
  return { message: "Época eliminada com sucesso" };
};
