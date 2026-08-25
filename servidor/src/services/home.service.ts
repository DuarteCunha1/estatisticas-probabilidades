import { db } from "../db/db.ts";
import { campeonatos, epocas, jogos, paises } from "../db/schema.ts";
import { asc, desc, eq } from "drizzle-orm";

export interface HomeDefaultsResponse {
  epoca_id: number | null;
  pais_id: number | null;
  campeonato_id: number | null;
}

/**
 * Obtém as configurações de seleção por omissão para a Homepage.
 * Regra:
 * 1. Se existirem jogos registados, seleciona a época, país e campeonato do jogo mais recente.
 * 2. Caso contrário:
 *    - Época: a época mais recente registada.
 *    - País: 'portugal' (ou o primeiro país por ordem alfabética).
 *    - Campeonato: o primeiro campeonato do país selecionado (ou o primeiro campeonato global).
 */
export const getHomeDefaults = async (): Promise<HomeDefaultsResponse> => {
  // 1. Tentar obter a época, país e campeonato a partir do jogo mais recente
  const [mostRecentGame] = await db
    .select({
      epoca_id: jogos.epoca_id,
      pais_id: jogos.pais_id,
      campeonato_id: jogos.campeonato_id,
    })
    .from(jogos)
    .orderBy(desc(jogos.data_jogo), desc(jogos.id))
    .limit(1);

  if (mostRecentGame) {
    return {
      epoca_id: mostRecentGame.epoca_id,
      pais_id: mostRecentGame.pais_id,
      campeonato_id: mostRecentGame.campeonato_id,
    };
  }

  // 2. Se não houverem jogos, calcular os defaults por omissão
  // 2a. Época mais recente
  const [mostRecentEpoca] = await db
    .select({ id: epocas.id })
    .from(epocas)
    .orderBy(desc(epocas.epoca))
    .limit(1);

  // 2b. País: procurar 'portugal', ou fallback para o primeiro alfabético
  const [portugalPais] = await db
    .select({ id: paises.id })
    .from(paises)
    .where(eq(paises.pais, "portugal"))
    .limit(1);

  let selectedPaisId: number | null = portugalPais ? portugalPais.id : null;

  if (!selectedPaisId) {
    const [firstPais] = await db
      .select({ id: paises.id })
      .from(paises)
      .orderBy(asc(paises.pais))
      .limit(1);
    selectedPaisId = firstPais ? firstPais.id : null;
  }

  // 2c. Campeonato: primeiro campeonato do país selecionado, ou primeiro campeonato global
  let selectedCampeonatoId: number | null = null;

  if (selectedPaisId) {
    const [campDoPais] = await db
      .select({ id: campeonatos.id })
      .from(campeonatos)
      .where(eq(campeonatos.pais_id, selectedPaisId))
      .orderBy(asc(campeonatos.campeonato))
      .limit(1);

    selectedCampeonatoId = campDoPais ? campDoPais.id : null;
  }

  if (!selectedCampeonatoId) {
    const [firstCamp] = await db
      .select({ id: campeonatos.id })
      .from(campeonatos)
      .orderBy(asc(campeonatos.campeonato))
      .limit(1);

    selectedCampeonatoId = firstCamp ? firstCamp.id : null;
  }

  return {
    epoca_id: mostRecentEpoca ? mostRecentEpoca.id : null,
    pais_id: selectedPaisId,
    campeonato_id: selectedCampeonatoId,
  };
};
