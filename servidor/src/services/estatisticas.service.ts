import { db } from "../db/db.ts";
import { jogos } from "../db/schema.ts";
import { and, eq, isNotNull } from "drizzle-orm";

export type Matriz6x10 = {
  MTR: number[];
  STR: number[];
  MINT: number[];
  SINT: number[];
  M2P: number[];
  S2P: number[];
};

export type Matriz3x10x10 = {
  TR: number[][];
  INT: number[][];
  "2P": number[][];
};

export type BlocoEstatisticas = {
  matriz6x10: Matriz6x10;
  TR: number[][];
  INT: number[][];
  "2P": number[][];
  somas: {
    TR: { marcados: number; sofridos: number };
    INT: { marcados: number; sofridos: number };
    "2P": { marcados: number; sofridos: number };
  };
};

/*export type RespostaEstatisticasGolos = {
  campeonato: BlocoEstatisticas;
  equipa1: BlocoEstatisticas;
  equipa2: BlocoEstatisticas;
  matriz3x10x10?: Matriz3x10x10;
};*/

const criarMatriz10x10Vazia = (): number[][] => {
  return Array.from({ length: 10 }, () => Array(10).fill(0));
};

const criarMatriz6x10Vazia = (): Matriz6x10 => ({
  MTR: Array(10).fill(0),
  STR: Array(10).fill(0),
  MINT: Array(10).fill(0),
  SINT: Array(10).fill(0),
  M2P: Array(10).fill(0),
  S2P: Array(10).fill(0),
});

const cap = (val: number): number => Math.min(Math.max(val, 0), 9);
const divSegura = (a: number, b: number): number => (b === 0 ? 0 : a / b);

const incrementar6x10 = (
  m6: Matriz6x10,
  marcadosTR: number,
  sofridosTR: number,
  marcadosINT: number,
  sofridosINT: number,
  marcados2P: number,
  sofridos2P: number,
): void => {
  m6.MTR[cap(marcadosTR)] += 1;
  m6.STR[cap(sofridosTR)] += 1;
  m6.MINT[cap(marcadosINT)] += 1;
  m6.SINT[cap(sofridosINT)] += 1;
  m6.M2P[cap(marcados2P)] += 1;
  m6.S2P[cap(sofridos2P)] += 1;
};

const incrementarMatriz10x10 = (
  matriz: number[][],
  marcados: number,
  sofridos: number,
): void => {
  matriz[cap(marcados)][cap(sofridos)] += 1;
};

export const calcularMatriz3x10x10 = (
  m6Camp: Matriz6x10,
  m6Eq1: Matriz6x10,
  m6Eq2: Matriz6x10,
): Matriz3x10x10 => {
  const eq1Ajustado = criarMatriz6x10Vazia();
  const eq2Ajustado = criarMatriz6x10Vazia();
  const m6Final = criarMatriz6x10Vazia();

  for (let g = 0; g < 10; g++) {
    // Equipa 1 (Cálculo Direto: Eq1 / Campeonato)
    eq1Ajustado.MTR[g] = divSegura(m6Eq1.MTR[g], m6Camp.MTR[g]);
    eq1Ajustado.STR[g] = divSegura(m6Eq1.STR[g], m6Camp.STR[g]);
    eq1Ajustado.MINT[g] = divSegura(m6Eq1.MINT[g], m6Camp.MINT[g]);
    eq1Ajustado.SINT[g] = divSegura(m6Eq1.SINT[g], m6Camp.SINT[g]);
    eq1Ajustado.M2P[g] = divSegura(m6Eq1.M2P[g], m6Camp.M2P[g]);
    eq1Ajustado.S2P[g] = divSegura(m6Eq1.S2P[g], m6Camp.S2P[g]);

    // Equipa 2 (Cálculo Invertido: Marcados Eq2 / Sofridos Camp, Sofridos Eq2 / Marcados Camp)
    eq2Ajustado.MTR[g] = divSegura(m6Eq2.MTR[g], m6Camp.STR[g]);
    eq2Ajustado.STR[g] = divSegura(m6Eq2.STR[g], m6Camp.MTR[g]);
    eq2Ajustado.MINT[g] = divSegura(m6Eq2.MINT[g], m6Camp.SINT[g]);
    eq2Ajustado.SINT[g] = divSegura(m6Eq2.SINT[g], m6Camp.MINT[g]);
    eq2Ajustado.M2P[g] = divSegura(m6Eq2.M2P[g], m6Camp.S2P[g]);
    eq2Ajustado.S2P[g] = divSegura(m6Eq2.S2P[g], m6Camp.M2P[g]);

    // Nova Matriz 6x10 Final (Multiplicação dos Fatores)
    m6Final.MTR[g] = m6Camp.MTR[g] * eq1Ajustado.MTR[g] * eq2Ajustado.STR[g];
    m6Final.STR[g] = m6Camp.STR[g] * eq1Ajustado.STR[g] * eq2Ajustado.MTR[g];
    m6Final.MINT[g] = m6Camp.MINT[g] * eq1Ajustado.MINT[g] *
      eq2Ajustado.SINT[g];
    m6Final.SINT[g] = m6Camp.SINT[g] * eq1Ajustado.SINT[g] *
      eq2Ajustado.MINT[g];
    m6Final.M2P[g] = m6Camp.M2P[g] * eq1Ajustado.M2P[g] * eq2Ajustado.S2P[g];
    m6Final.S2P[g] = m6Camp.S2P[g] * eq1Ajustado.S2P[g] * eq2Ajustado.M2P[g];
  }

  // Matriz 3x10x10 Apurada (TR, INT, 2P)
  const matrizTR = criarMatriz10x10Vazia();
  const matrizINT = criarMatriz10x10Vazia();
  const matriz2P = criarMatriz10x10Vazia();

  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 10; j++) {
      matrizTR[i][j] = Number((m6Final.MTR[i] * m6Final.STR[j]).toFixed(4));
      matrizINT[i][j] = Number((m6Final.MINT[i] * m6Final.SINT[j]).toFixed(4));
      matriz2P[i][j] = Number((m6Final.M2P[i] * m6Final.S2P[j]).toFixed(4));
    }
  }

  return {
    TR: matrizTR,
    INT: matrizINT,
    "2P": matriz2P,
  };
};

export const calcularMatrizGolos = (
  jogosLista: Array<{
    equipa1_id: number;
    equipa2_id: number;
    gtr1: number | null;
    gtr2: number | null;
    gint1: number | null;
    gint2: number | null;
  }>,
  equipa1_id: number,
  equipa2_id: number,
) => {
  const m6Campeonato = criarMatriz6x10Vazia();
  const m6Equipa1 = criarMatriz6x10Vazia();
  const m6Equipa2 = criarMatriz6x10Vazia();

  const m10Camp = {
    TR: criarMatriz10x10Vazia(),
    INT: criarMatriz10x10Vazia(),
    "2P": criarMatriz10x10Vazia(),
  };
  const m10Eq1 = {
    TR: criarMatriz10x10Vazia(),
    INT: criarMatriz10x10Vazia(),
    "2P": criarMatriz10x10Vazia(),
  };
  const m10Eq2 = {
    TR: criarMatriz10x10Vazia(),
    INT: criarMatriz10x10Vazia(),
    "2P": criarMatriz10x10Vazia(),
  };

  for (const j of jogosLista) {
    if (
      j.gtr1 === null ||
      j.gtr2 === null ||
      j.gint1 === null ||
      j.gint2 === null
    ) {
      continue;
    }

    const gtr1 = j.gtr1;
    const gtr2 = j.gtr2;
    const gint1 = j.gint1;
    const gint2 = j.gint2;
    const g2p1 = gtr1 - gint1;
    const g2p2 = gtr2 - gint2;

    // Campeonato
    incrementar6x10(m6Campeonato, gtr1, gtr2, gint1, gint2, g2p1, g2p2);
    incrementarMatriz10x10(m10Camp.TR, gtr1, gtr2);
    incrementarMatriz10x10(m10Camp.INT, gint1, gint2);
    incrementarMatriz10x10(m10Camp["2P"], g2p1, g2p2);

    // Equipa 1 (Casa ou Fora)
    if (j.equipa1_id === equipa1_id) {
      incrementar6x10(m6Equipa1, gtr1, gtr2, gint1, gint2, g2p1, g2p2);
      incrementarMatriz10x10(m10Eq1.TR, gtr1, gtr2);
      incrementarMatriz10x10(m10Eq1.INT, gint1, gint2);
      incrementarMatriz10x10(m10Eq1["2P"], g2p1, g2p2);
    } else if (j.equipa2_id === equipa1_id) {
      incrementar6x10(m6Equipa1, gtr2, gtr1, gint2, gint1, g2p2, g2p1);
      incrementarMatriz10x10(m10Eq1.TR, gtr2, gtr1);
      incrementarMatriz10x10(m10Eq1.INT, gint2, gint1);
      incrementarMatriz10x10(m10Eq1["2P"], g2p2, g2p1);
    }

    /*// Equipa 1 - Casa
    if (j.equipa1_id === equipa1_id) {
      incrementar6x10(m6Equipa1, gtr1, gtr2, gint1, gint2, g2p1, g2p2);
      incrementarMatriz10x10(m10Eq1.TR, gtr1, gtr2);
      incrementarMatriz10x10(m10Eq1.INT, gint1, gint2);
      incrementarMatriz10x10(m10Eq1["2P"], g2p1, g2p2);
    }*/

    // Equipa 2 (Casa ou Fora)
    if (j.equipa1_id === equipa2_id) {
      incrementar6x10(m6Equipa2, gtr1, gtr2, gint1, gint2, g2p1, g2p2);
      incrementarMatriz10x10(m10Eq2.TR, gtr1, gtr2);
      incrementarMatriz10x10(m10Eq2.INT, gint1, gint2);
      incrementarMatriz10x10(m10Eq2["2P"], g2p1, g2p2);
    } else if (j.equipa2_id === equipa2_id) {
      incrementar6x10(m6Equipa2, gtr2, gtr1, gint2, gint1, g2p2, g2p1);
      incrementarMatriz10x10(m10Eq2.TR, gtr2, gtr1);
      incrementarMatriz10x10(m10Eq2.INT, gint2, gint1);
      incrementarMatriz10x10(m10Eq2["2P"], g2p2, g2p1);
    }

    /*// Equipa 2 - Fora
    if (j.equipa2_id === equipa2_id) {
      incrementar6x10(m6Equipa2, gtr2, gtr1, gint2, gint1, g2p2, g2p1);
      incrementarMatriz10x10(m10Eq2.TR, gtr2, gtr1);
      incrementarMatriz10x10(m10Eq2.INT, gint2, gint1);
      incrementarMatriz10x10(m10Eq2["2P"], g2p2, g2p1);
    }*/
  }

  return {
    campeonato: { ...m10Camp, matriz6x10: m6Campeonato },
    equipa1: { ...m10Eq1, matriz6x10: m6Equipa1 },
    equipa2: { ...m10Eq2, matriz6x10: m6Equipa2 },
  };
};

export type TotaisGolos = {
  marcados: number;
  sofridos: number;
};

export type BlocoSomas = {
  TR: TotaisGolos;
  INT: TotaisGolos;
  "2P": TotaisGolos;
};

export type RespostaSomasGolos = {
  campeonato: BlocoSomas;
  equipa1: BlocoSomas;
  equipa2: BlocoSomas;
};

export const calcularSomasGolos = (
  jogosLista: Array<{
    equipa1_id: number;
    equipa2_id: number;
    gtr1: number | null;
    gtr2: number | null;
    gint1: number | null;
    gint2: number | null;
  }>,
  equipa1_id: number,
  equipa2_id: number,
): RespostaSomasGolos => {
  const initBloco = (): BlocoSomas => ({
    TR: { marcados: 0, sofridos: 0 },
    INT: { marcados: 0, sofridos: 0 },
    "2P": { marcados: 0, sofridos: 0 },
  });

  const res: RespostaSomasGolos = {
    campeonato: initBloco(),
    equipa1: initBloco(),
    equipa2: initBloco(),
  };

  for (const j of jogosLista) {
    if (
      j.gtr1 === null ||
      j.gtr2 === null ||
      j.gint1 === null ||
      j.gint2 === null
    ) {
      continue;
    }

    const gtr1 = j.gtr1;
    const gtr2 = j.gtr2;
    const gint1 = j.gint1;
    const gint2 = j.gint2;
    const g2p1 = gtr1 - gint1;
    const g2p2 = gtr2 - gint2;

    // Campeonato
    res.campeonato.TR.marcados += gtr1;
    res.campeonato.TR.sofridos += gtr2;
    res.campeonato.INT.marcados += gint1;
    res.campeonato.INT.sofridos += gint2;
    res.campeonato["2P"].marcados += g2p1;
    res.campeonato["2P"].sofridos += g2p2;

    // Equipa 1
    if (j.equipa1_id === equipa1_id) {
      res.equipa1.TR.marcados += gtr1;
      res.equipa1.TR.sofridos += gtr2;
      res.equipa1.INT.marcados += gint1;
      res.equipa1.INT.sofridos += gint2;
      res.equipa1["2P"].marcados += g2p1;
      res.equipa1["2P"].sofridos += g2p2;
    } else if (j.equipa2_id === equipa1_id) {
      res.equipa1.TR.marcados += gtr2;
      res.equipa1.TR.sofridos += gtr1;
      res.equipa1.INT.marcados += gint2;
      res.equipa1.INT.sofridos += gint1;
      res.equipa1["2P"].marcados += g2p2;
      res.equipa1["2P"].sofridos += g2p1;
    }

    // Equipa 2
    if (j.equipa1_id === equipa2_id) {
      res.equipa2.TR.marcados += gtr1;
      res.equipa2.TR.sofridos += gtr2;
      res.equipa2.INT.marcados += gint1;
      res.equipa2.INT.sofridos += gint2;
      res.equipa2["2P"].marcados += g2p1;
      res.equipa2["2P"].sofridos += g2p2;
    } else if (j.equipa2_id === equipa2_id) {
      res.equipa2.TR.marcados += gtr2;
      res.equipa2.TR.sofridos += gtr1;
      res.equipa2.INT.marcados += gint2;
      res.equipa2.INT.sofridos += gint1;
      res.equipa2["2P"].marcados += g2p2;
      res.equipa2["2P"].sofridos += g2p1;
    }
  }

  return res;
};

export const getEstatisticasGolos = async (
  epoca_id: number,
  campeonato_id: number,
  equipa1_id: number,
  equipa2_id: number,
) => {
  const listaJogos = await db
    .select({
      equipa1_id: jogos.equipa1_id,
      equipa2_id: jogos.equipa2_id,
      gtr1: jogos.gtr1,
      gtr2: jogos.gtr2,
      gint1: jogos.gint1,
      gint2: jogos.gint2,
    })
    .from(jogos)
    .where(
      and(
        eq(jogos.epoca_id, epoca_id),
        eq(jogos.campeonato_id, campeonato_id),
        isNotNull(jogos.gtr1),
        isNotNull(jogos.gtr2),
        isNotNull(jogos.gint1),
        isNotNull(jogos.gint2),
      ),
    );

  const matrizes = calcularMatrizGolos(listaJogos, equipa1_id, equipa2_id);
  const somas = calcularSomasGolos(listaJogos, equipa1_id, equipa2_id);
  const matriz3x10x10 = calcularMatriz3x10x10(
    matrizes.campeonato.matriz6x10,
    matrizes.equipa1.matriz6x10,
    matrizes.equipa2.matriz6x10,
  );

  return {
    campeonato: {
      matriz6x10: matrizes.campeonato.matriz6x10,
      TR: matrizes.campeonato.TR,
      INT: matrizes.campeonato.INT,
      "2P": matrizes.campeonato["2P"],
      somas: somas.campeonato,
    },
    equipa1: {
      matriz6x10: matrizes.equipa1.matriz6x10,
      TR: matrizes.equipa1.TR,
      INT: matrizes.equipa1.INT,
      "2P": matrizes.equipa1["2P"],
      somas: somas.equipa1,
    },
    equipa2: {
      matriz6x10: matrizes.equipa2.matriz6x10,
      TR: matrizes.equipa2.TR,
      INT: matrizes.equipa2.INT,
      "2P": matrizes.equipa2["2P"],
      somas: somas.equipa2,
    },
    matriz3x10x10,
  };
};
