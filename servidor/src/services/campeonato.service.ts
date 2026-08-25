import { db } from "../db/db.ts";
import { campeonatos, equipas, jogos, paises } from "../db/schema.ts";
import { asc, count, eq } from "drizzle-orm";

/**
 * Obtém todos os campeonatos da base de dados, ordenados por ordem crescente por país.
 * @returns {Promise<campeonato[]>} Uma promessa que resolve para um array de objetos de campeonato.
 */
export const getAllCampeonatos = async () => {
  const allCampeonatos = await db
    .select({
      id: campeonatos.id,
      campeonato: campeonatos.campeonato,
      pais_id: campeonatos.pais_id,
      pais: {
        id: paises.id,
        pais: paises.pais,
      },
    })
    .from(campeonatos)
    .innerJoin(paises, eq(campeonatos.pais_id, paises.id))
    .orderBy(asc(paises.pais), asc(campeonatos.campeonato));

  return allCampeonatos;
};

/**
 * Obtém um campeonato pelo seu "ID".
 * @param {number} id - O "ID" do campeonato a ser procurado.
 * @returns {Promise<campeonato | undefined>} Uma promessa que resolve para o objeto do campeonato, ou undefined se não for encontrado.
 */
export const getCampeonatoById = async (id: number) => {
  const campeonato = await db
    .select()
    .from(campeonatos)
    .where(eq(campeonatos.id, id))
    .limit(1);
  return campeonato[0];
};

/**
 * Cria um campeonato na base de dados.
 * @param campeonato - O nome do novo campeonato.
 * @param pais_id - O "ID" do país associado ao campeonato.
 * @returns {Promise<campeonato | { error: string }>} O objeto do campeonato criado ou um objeto de erro em caso de falha
 */
export const createCampeonato = async (campeonato: string, pais_id: number) => {
  try {
    const [newCampeonato] = await db
      .insert(campeonatos)
      .values({ campeonato, pais_id })
      .returning();
    return newCampeonato;
  } catch (err) {
    if (err instanceof Error && "code" in err) {
      if (err.code === "23505") {
        return { error: "Campeonato já existe" };
      }
      if (err.code === "23503") {
        return { error: "País associado não existe" };
      }
      if (err.code === "23514") {
        return { error: "Campeonato a inserir não é válido" };
      }
    }
    throw err;
  }
};

/**
 * Atualiza um campeonato existente.
 * @param id - O "ID" do campeonato a ser atualizado.
 * @param campeonato - O novo nome para o campeonato.
 * @param pais_id - O "ID" do país associado.
 * @returns {Promise<campeonato | { error: string }>} O objeto do campeonato atualizado ou um objeto de erro em caso de falha
 */
export const updateCampeonato = async (
  id: number,
  campeonato: string,
  pais_id: number,
) => {
  try {
    const [updatedCampeonato] = await db
      .update(campeonatos)
      .set({ campeonato, pais_id })
      .where(eq(campeonatos.id, id))
      .returning();

    if (!updatedCampeonato) {
      return { error: "Campeonato não encontrado" };
    }
    return updatedCampeonato;
  } catch (err) {
    if (err instanceof Error && "code" in err) {
      if (err.code === "23505") {
        return { error: "Campeonato já existe" };
      }
      if (err.code === "23503") {
        return { error: "País associado não existe" };
      }
      if (err.code === "23514") {
        return { error: "Campeonato a inserir não é válido" };
      }
    }
    throw err;
  }
};

/**
 * Remove um campeonato da base de dados.
 * @param id - O "ID" do campeonato a ser removido.
 * @returns {Promise<{ message: string } | { error: string }>} Uma mensagem de sucesso ou um objeto de erro em caso de falha
 */
export const deleteCampeonato = async (id: number) => {
  const existingCampeonato = await getCampeonatoById(id);
  if (!existingCampeonato) {
    return { error: "Campeonato não encontrado" };
  }

  const [dependencies] = await db
    .select({
      equipasCount: count(equipas.id),
      jogosCount: count(jogos.id),
    })
    .from(campeonatos)
    .leftJoin(equipas, eq(campeonatos.id, equipas.campeonato_id))
    .leftJoin(jogos, eq(campeonatos.id, jogos.campeonato_id))
    .where(eq(campeonatos.id, id))
    .groupBy(campeonatos.id);

  if (
    dependencies &&
    (dependencies.equipasCount > 0 || dependencies.jogosCount > 0)
  ) {
    return {
      error:
        "Não é possível apagar um campeonato com equipas ou jogos associados",
    };
  }

  await db.delete(campeonatos).where(eq(campeonatos.id, id));
  return { message: "Campeonato eliminado com sucesso" };
};

export interface ClassificacaoItem {
  team_name: string;
  pontos: number;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golos_marcados: number;
  golos_sofridos: number;
}

/**
 * Obtém a classificação completa de um campeonato pelo seu "ID".
 * @param {number} campeonatoId - O "ID" do campeonato.
 * @returns {Promise<ClassificacaoItem[] | { error: string }>} Tabela de classificação ordenada ou objeto de erro.
 */
export const getClassificacaoByCampeonatoId = async (
  campeonatoId: number,
): Promise<ClassificacaoItem[] | { error: string }> => {
  const campeonato = await getCampeonatoById(campeonatoId);
  if (!campeonato) {
    return { error: "Campeonato não encontrado" };
  }

  // 1. Buscar todas as equipas associadas ao campeonato
  const equipasDoCampeonato = await db
    .select({
      id: equipas.id,
      equipa: equipas.equipa,
    })
    .from(equipas)
    .where(eq(equipas.campeonato_id, campeonatoId));

  const mapStats = new Map<number, ClassificacaoItem>();

  for (const eqItem of equipasDoCampeonato) {
    mapStats.set(eqItem.id, {
      team_name: eqItem.equipa,
      pontos: 0,
      jogos: 0,
      vitorias: 0,
      empates: 0,
      derrotas: 0,
      golos_marcados: 0,
      golos_sofridos: 0,
    });
  }

  // 2. Buscar todos os jogos do campeonato com golos registados
  const jogosDoCampeonato = await db
    .select({
      equipa1_id: jogos.equipa1_id,
      equipa2_id: jogos.equipa2_id,
      gtr1: jogos.gtr1,
      gtr2: jogos.gtr2,
    })
    .from(jogos)
    .where(eq(jogos.campeonato_id, campeonatoId));

  for (const jg of jogosDoCampeonato) {
    if (jg.gtr1 === null || jg.gtr2 === null) continue;

    const stats1 = mapStats.get(jg.equipa1_id);
    const stats2 = mapStats.get(jg.equipa2_id);

    if (stats1) {
      stats1.jogos += 1;
      stats1.golos_marcados += jg.gtr1;
      stats1.golos_sofridos += jg.gtr2;

      if (jg.gtr1 > jg.gtr2) {
        stats1.vitorias += 1;
        stats1.pontos += 3;
      } else if (jg.gtr1 === jg.gtr2) {
        stats1.empates += 1;
        stats1.pontos += 1;
      } else {
        stats1.derrotas += 1;
      }
    }

    if (stats2) {
      stats2.jogos += 1;
      stats2.golos_marcados += jg.gtr2;
      stats2.golos_sofridos += jg.gtr1;

      if (jg.gtr2 > jg.gtr1) {
        stats2.vitorias += 1;
        stats2.pontos += 3;
      } else if (jg.gtr2 === jg.gtr1) {
        stats2.empates += 1;
        stats2.pontos += 1;
      } else {
        stats2.derrotas += 1;
      }
    }
  }

  // 3. Ordenar por Pontos (desc), Vitórias (desc), Dif. Golos (desc), GM (desc), Nome (asc)
  const classificacao = Array.from(mapStats.values());

  classificacao.sort((a, b) => {
    if (b.pontos !== a.pontos) return b.pontos - a.pontos;
    if (b.vitorias !== a.vitorias) return b.vitorias - a.vitorias;
    const diffA = a.golos_marcados - a.golos_sofridos;
    const diffB = b.golos_marcados - b.golos_sofridos;
    if (diffB !== diffA) return diffB - diffA;
    if (b.golos_marcados !== a.golos_marcados) {
      return b.golos_marcados - a.golos_marcados;
    }
    return a.team_name.localeCompare(b.team_name);
  });

  return classificacao;
};
