import { db } from "../db/db.ts";
import { campeonatos, equipas, jogos, paises } from "../db/schema.ts";
import { and, asc, eq, or } from "drizzle-orm";

/**
 * Obtém todas as equipas ativas ou inativas, incluindo dados do campeonato e país.
 * Pode ser filtrado por um campeonato específico.
 * @returns {Promise<any[]>} Lista de equipas ordenadas por campeonato e depois por nome da equipa.
 */
export const getAllEquipas = async () => {
  return await db
    .select({
      id: equipas.id,
      equipa: equipas.equipa,
      ativo: equipas.ativo,
      campeonato_id: equipas.campeonato_id,
      campeonato: {
        id: campeonatos.id,
        campeonato: campeonatos.campeonato,
        pais_id: campeonatos.pais_id,
        pais_nome: paises.pais,
      },
    })
    .from(equipas)
    .innerJoin(campeonatos, eq(equipas.campeonato_id, campeonatos.id))
    .innerJoin(paises, eq(campeonatos.pais_id, paises.id))
    .orderBy(asc(campeonatos.campeonato), asc(equipas.equipa));
};

/**
 * Procura uma equipa específica pelo seu "ID".
 * @param {number} id - O "ID" da equipa.
 * @returns {Promise<any | undefined>} A equipa encontrada ou undefined.
 */
export const getEquipaById = async (id: number) => {
  const result = await db.select().from(equipas).where(eq(equipas.id, id))
    .limit(1);
  return result[0];
};

/**
 * Obtém as equipas ativas de um determinado campeonato. (Versão simplificada sem JOINs)
 * @param {number} campeonatoId - O "ID" do campeonato.
 * @returns {Promise<any[]>} Lista de equipas.
 */
export const getEquipasByCampeonatoId = async (campeonatoId: number) => {
  return await db
    .select({
      id: equipas.id,
      equipa: equipas.equipa,
    })
    .from(equipas)
    .where(
      and(
        eq(equipas.campeonato_id, campeonatoId),
        eq(equipas.ativo, true),
      ),
    )
    .orderBy(asc(equipas.equipa));
};

/**
 * Cria uma equipa associada a um campeonato.
 * @param {string} equipa - Nome da equipa.
 * @param {number} campeonato_id - "ID" do campeonato.
 * @param {boolean} [ativo=true] - Estado da equipa (ativa/inativa).
 * @returns {Promise<any | { error: string }>} O objeto criado ou um erro.
 */
export const createEquipa = async (
  equipa: string,
  campeonato_id: number,
  ativo: boolean = true,
) => {
  try {
    const [newEquipa] = await db
      .insert(equipas)
      .values({ equipa, campeonato_id, ativo })
      .returning();

    return newEquipa;
  } catch (err) {
    if (err instanceof Error && "code" in err) {
      if (err.code === "23505") {
        return {
          error: "Esta equipa já se encontra registada neste campeonato",
        };
      }
      if (err.code === "23503") {
        return { error: "Campeonato associado não existe" };
      }
      if (err.code === "23514") {
        return {
          error: "Dados inseridos incorretos (formato do nome da equipa)",
        };
      }
    }
    throw err;
  }
};

/**
 * Atualiza os dados de uma equipa.
 * @param {number} id - "ID" da equipa.
 * @param {string} equipa - Novo nome.
 * @param {number} campeonato_id - Novo "ID" de campeonato.
 * @param {boolean} [ativo] - Novo estado (opcional).
 * @returns {Promise<any | { error: string }>} Objeto atualizado ou erro.
 */
export const updateEquipa = async (
  id: number,
  equipa: string,
  campeonato_id: number,
  ativo?: boolean,
) => {
  try {
    const updatePayload: {
      equipa: string;
      campeonato_id: number;
      ativo?: boolean;
    } = {
      equipa,
      campeonato_id,
    };
    if (ativo !== undefined) {
      updatePayload.ativo = ativo;
    }

    const [updatedEquipa] = await db
      .update(equipas)
      .set(updatePayload)
      .where(eq(equipas.id, id))
      .returning();

    if (!updatedEquipa) {
      return { error: "Equipa não encontrada" };
    }

    return updatedEquipa;
  } catch (err) {
    if (err instanceof Error && "code" in err) {
      if (err.code === "23505") {
        return { error: "Equipa existente no campeonato selecionado" };
      }
      if (err.code === "23503") {
        return { error: "Campeonato associado não existe" };
      }
      if (err.code === "23514") {
        return {
          error: "Dados inseridos incorretos (formato do nome da equipa)",
        };
      }
    }
    throw err;
  }
};

/**
 * Remove uma equipa se não existirem jogos associados.
 * @param {number} id - O "ID" da equipa.
 * @returns {Promise<{ message: string } | { error: string }>} Sucesso ou erro.
 */
export const deleteEquipa = async (id: number) => {
  const existingEquipa = await getEquipaById(id);
  if (!existingEquipa) {
    return { error: "Equipa não encontrada" };
  }

  const jogosAssociated = await db
    .select({ id: jogos.id })
    .from(jogos)
    .where(
      or(
        eq(jogos.equipa1_id, id),
        eq(jogos.equipa2_id, id),
      ),
    )
    .limit(1);

  if (jogosAssociated.length > 0) {
    return {
      error:
        "Não é possível eliminar uma equipa que já possui jogos associados",
    };
  }

  await db.delete(equipas).where(eq(equipas.id, id));

  return { message: "Equipa eliminada com sucesso" };
};
