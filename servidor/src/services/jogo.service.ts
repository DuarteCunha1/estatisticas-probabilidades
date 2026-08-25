import { db } from "../db/db.ts";
import { campeonatos, epocas, equipas, jogos, paises } from "../db/schema.ts";
import { and, asc, desc, eq, isNotNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

const equipaCasa = alias(equipas, "equipaCasa");
const equipaFora = alias(equipas, "equipaFora");

export const getAllJogos = async () => {
  return await db
    .select({
      id: jogos.id,
      data_jogo: jogos.data_jogo,
      epoca_id: jogos.epoca_id,
      pais_id: jogos.pais_id,
      campeonato_id: jogos.campeonato_id,
      equipa1_id: jogos.equipa1_id,
      equipa2_id: jogos.equipa2_id,
      gtr1: jogos.gtr1,
      gtr2: jogos.gtr2,
      gint1: jogos.gint1,
      gint2: jogos.gint2,
      epoca: {
        id: epocas.id,
        epoca: epocas.epoca,
      },
      pais: {
        id: paises.id,
        pais: paises.pais,
      },
      campeonato: {
        id: campeonatos.id,
        campeonato: campeonatos.campeonato,
      },
      equipa1: {
        id: equipaCasa.id,
        equipa: equipaCasa.equipa,
      },
      equipa2: {
        id: equipaFora.id,
        equipa: equipaFora.equipa,
      },
    })
    .from(jogos)
    .innerJoin(epocas, eq(jogos.epoca_id, epocas.id))
    .innerJoin(paises, eq(jogos.pais_id, paises.id))
    .innerJoin(campeonatos, eq(jogos.campeonato_id, campeonatos.id))
    .innerJoin(equipaCasa, eq(jogos.equipa1_id, equipaCasa.id))
    .innerJoin(equipaFora, eq(jogos.equipa2_id, equipaFora.id))
    .orderBy(asc(jogos.data_jogo));
};

export interface ResultadosFilters {
  campeonato_id?: number;
  epoca_id?: number;
}

export const getResultadosJogos = async (filters: ResultadosFilters = {}) => {
  const conditions = [
    isNotNull(jogos.gtr1),
    isNotNull(jogos.gtr2),
  ];

  if (filters.campeonato_id && !isNaN(filters.campeonato_id)) {
    conditions.push(eq(jogos.campeonato_id, filters.campeonato_id));
  }

  if (filters.epoca_id && !isNaN(filters.epoca_id)) {
    conditions.push(eq(jogos.epoca_id, filters.epoca_id));
  }

  return await db
    .select({
      id: jogos.id,
      data_jogo: jogos.data_jogo,
      epoca_id: jogos.epoca_id,
      pais_id: jogos.pais_id,
      campeonato_id: jogos.campeonato_id,
      equipa1_id: jogos.equipa1_id,
      equipa2_id: jogos.equipa2_id,
      gtr1: jogos.gtr1,
      gtr2: jogos.gtr2,
      gint1: jogos.gint1,
      gint2: jogos.gint2,
      epoca: {
        id: epocas.id,
        epoca: epocas.epoca,
      },
      pais: {
        id: paises.id,
        pais: paises.pais,
      },
      campeonato: {
        id: campeonatos.id,
        campeonato: campeonatos.campeonato,
      },
      equipa1: {
        id: equipaCasa.id,
        equipa: equipaCasa.equipa,
      },
      equipa2: {
        id: equipaFora.id,
        equipa: equipaFora.equipa,
      },
    })
    .from(jogos)
    .innerJoin(epocas, eq(jogos.epoca_id, epocas.id))
    .innerJoin(paises, eq(jogos.pais_id, paises.id))
    .innerJoin(campeonatos, eq(jogos.campeonato_id, campeonatos.id))
    .innerJoin(equipaCasa, eq(jogos.equipa1_id, equipaCasa.id))
    .innerJoin(equipaFora, eq(jogos.equipa2_id, equipaFora.id))
    .where(and(...conditions))
    .orderBy(desc(jogos.data_jogo), desc(jogos.id));
};

export const getJogoById = async (id: number) => {
  const result = await db.select().from(jogos).where(eq(jogos.id, id)).limit(1);
  return result[0];
};

type CreateJogoPayload = {
  data_jogo: string;
  epoca_id: number;
  pais_id: number;
  campeonato_id: number;
  equipa1_id: number;
  equipa2_id: number;
  gtr1: number;
  gtr2: number;
  gint1: number;
  gint2: number;
};

export const createJogo = async (payload: CreateJogoPayload) => {
  const { equipa1_id, equipa2_id, campeonato_id } = payload;

  // Verificar se ambas as equipas pertencem ao campeonato indicado
  const equipa1 = await db.select().from(equipas).where(
    eq(equipas.id, equipa1_id),
  ).limit(1);
  const equipa2 = await db.select().from(equipas).where(
    eq(equipas.id, equipa2_id),
  ).limit(1);

  if (
    equipa1.length === 0 || equipa2.length === 0 ||
    equipa1[0].campeonato_id !== campeonato_id ||
    equipa2[0].campeonato_id !== campeonato_id
  ) {
    return {
      error: "Uma ou ambas as equipas não pertencem ao campeonato indicado",
    };
  }

  try {
    const [newJogo] = await db
      .insert(jogos)
      .values({ ...payload })
      .returning();

    return newJogo;
  } catch (err) {
    if (err instanceof Error && "code" in err) {
      if (err.code === "23505") {
        return {
          error:
            "Já existe um jogo registado para esta data, campeonato e equipas",
        };
      }
      if (err.code === "23503") {
        return {
          error:
            "Uma das entidades associadas (época, país, campeonato ou equipa) não existe",
        };
      }
      if (err.code === "23514") {
        return {
          error:
            "Dados inválidos: Verifique se as equipas são diferentes e se os golos são consistentes",
        };
      }
    }
    throw err;
  }
};

type UpdateJogoPayload = Partial<CreateJogoPayload>;

export const updateJogo = async (id: number, payload: UpdateJogoPayload) => {
  try {
    const [updatedJogo] = await db
      .update(jogos)
      .set({ ...payload })
      .where(eq(jogos.id, id))
      .returning();

    if (!updatedJogo) {
      return { error: "Jogo não encontrado" };
    }

    return updatedJogo;
  } catch (err) {
    if (err instanceof Error && "code" in err) {
      if (err.code === "23505") {
        return {
          error:
            "Já existe um jogo registado para esta data, campeonato e equipas",
        };
      }
      if (err.code === "23503") {
        return {
          error:
            "Uma das entidades associadas (época, país, campeonato ou equipa) não existe",
        };
      }
      if (err.code === "23514") {
        return {
          error:
            "Dados inválidos: Verifique se as equipas são diferentes e se os golos são consistentes",
        };
      }
    }
    throw err;
  }
};

export const deleteJogo = async (id: number) => {
  const existingJogo = await getJogoById(id);
  if (!existingJogo) {
    return { error: "Jogo não encontrado" };
  }

  await db.delete(jogos).where(eq(jogos.id, id));
  return { message: "Jogo eliminado com sucesso" };
};
