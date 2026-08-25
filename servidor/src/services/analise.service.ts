import { db } from "../db/db.ts";
import { jogos } from "../db/schema.ts";
import { and, eq, isNotNull } from "drizzle-orm";
import {
  calcularMatriz3x10x10,
  calcularMatrizGolos,
} from "./estatisticas.service.ts";

export type QtdPct = {
  qtd: number;
  pct: number;
};

export type Mercado1X2 = {
  vitoria_casa: QtdPct;
  empate: QtdPct;
  vitoria_fora: QtdPct;
};

export type MercadoUnderOver = {
  o05: QtdPct;
  u05: QtdPct;
  o15: QtdPct;
  u15: QtdPct;
  o25: QtdPct;
  u25: QtdPct;
  o35: QtdPct;
  u35: QtdPct;
  o45: QtdPct;
  u45: QtdPct;
};

export type MercadoAmbasMarcam = {
  sim: QtdPct;
  nao: QtdPct;
};

export type BlocoMercadoPeriodo = {
  total_jogos: number;
  mercado1X2: Mercado1X2;
  underOver: MercadoUnderOver;
  ambasMarcam: MercadoAmbasMarcam;
};

export type BlocoMercado = {
  TR: BlocoMercadoPeriodo;
  INT: BlocoMercadoPeriodo;
  "2P": BlocoMercadoPeriodo;
};

export type RespostaAnaliseMercado = {
  campeonato: BlocoMercado;
  equipa1: BlocoMercado;
  equipa2: BlocoMercado;
  equipa1_casa: BlocoMercado;
  equipa2_fora: BlocoMercado;
  modelo: BlocoMercado;
};

type JogoSimples = {
  equipa1_id: number;
  equipa2_id: number;
  gtr1: number | null;
  gtr2: number | null;
  gint1: number | null;
  gint2: number | null;
};

const calcPct = (qtd: number, total: number): number => {
  if (total === 0) return 0;
  return Number(((qtd / total) * 100).toFixed(2));
};

const processarPeriodo = (
  jogos: Array<{ marcados: number; sofridos: number }>,
): BlocoMercadoPeriodo => {
  const total = jogos.length;
  let vit = 0;
  let emp = 0;
  let der = 0;

  let o05 = 0, u05 = 0;
  let o15 = 0, u15 = 0;
  let o25 = 0, u25 = 0;
  let o35 = 0, u35 = 0;
  let o45 = 0, u45 = 0;

  let bttsSim = 0;
  let bttsNao = 0;

  for (const j of jogos) {
    if (j.marcados > j.sofridos) vit++;
    else if (j.marcados === j.sofridos) emp++;
    else der++;

    const totGolos = j.marcados + j.sofridos;
    if (totGolos > 0.5) o05++;
    else u05++;
    if (totGolos > 1.5) o15++;
    else u15++;
    if (totGolos > 2.5) o25++;
    else u25++;
    if (totGolos > 3.5) o35++;
    else u35++;
    if (totGolos > 4.5) o45++;
    else u45++;

    if (j.marcados > 0 && j.sofridos > 0) bttsSim++;
    else bttsNao++;
  }

  return {
    total_jogos: total,
    mercado1X2: {
      vitoria_casa: { qtd: vit, pct: calcPct(vit, total) },
      empate: { qtd: emp, pct: calcPct(emp, total) },
      vitoria_fora: { qtd: der, pct: calcPct(der, total) },
    },
    underOver: {
      o05: { qtd: o05, pct: calcPct(o05, total) },
      u05: { qtd: u05, pct: calcPct(u05, total) },
      o15: { qtd: o15, pct: calcPct(o15, total) },
      u15: { qtd: u15, pct: calcPct(u15, total) },
      o25: { qtd: o25, pct: calcPct(o25, total) },
      u25: { qtd: u25, pct: calcPct(u25, total) },
      o35: { qtd: o35, pct: calcPct(o35, total) },
      u35: { qtd: u35, pct: calcPct(u35, total) },
      o45: { qtd: o45, pct: calcPct(o45, total) },
      u45: { qtd: u45, pct: calcPct(u45, total) },
    },
    ambasMarcam: {
      sim: { qtd: bttsSim, pct: calcPct(bttsSim, total) },
      nao: { qtd: bttsNao, pct: calcPct(bttsNao, total) },
    },
  };
};

/*const processarPeriodoEquipaFora = (
  jogos: Array<{ marcados: number; sofridos: number }>,
): BlocoMercadoPeriodo => {
  const total = jogos.length;
  let vitFora = 0;
  let emp = 0;
  let vitCasa = 0;

  let o05 = 0, u05 = 0;
  let o15 = 0, u15 = 0;
  let o25 = 0, u25 = 0;
  let o35 = 0, u35 = 0;
  let o45 = 0, u45 = 0;

  let bttsSim = 0;
  let bttsNao = 0;

  for (const j of jogos) {
    if (j.marcados > j.sofridos) vitFora++;
    else if (j.marcados === j.sofridos) emp++;
    else vitCasa++;

    const totGolos = j.marcados + j.sofridos;
    if (totGolos > 0.5) o05++;
    else u05++;
    if (totGolos > 1.5) o15++;
    else u15++;
    if (totGolos > 2.5) o25++;
    else u25++;
    if (totGolos > 3.5) o35++;
    else u35++;
    if (totGolos > 4.5) o45++;
    else u45++;

    if (j.marcados > 0 && j.sofridos > 0) bttsSim++;
    else bttsNao++;
  }

  return {
    total_jogos: total,
    mercado1X2: {
      vitoria_casa: { qtd: vitCasa, pct: calcPct(vitCasa, total) },
      empate: { qtd: emp, pct: calcPct(emp, total) },
      vitoria_fora: { qtd: vitFora, pct: calcPct(vitFora, total) },
    },
    underOver: {
      o05: { qtd: o05, pct: calcPct(o05, total) },
      u05: { qtd: u05, pct: calcPct(u05, total) },
      o15: { qtd: o15, pct: calcPct(o15, total) },
      u15: { qtd: u15, pct: calcPct(u15, total) },
      o25: { qtd: o25, pct: calcPct(o25, total) },
      u25: { qtd: u25, pct: calcPct(u25, total) },
      o35: { qtd: o35, pct: calcPct(o35, total) },
      u35: { qtd: u35, pct: calcPct(u35, total) },
      o45: { qtd: o45, pct: calcPct(o45, total) },
      u45: { qtd: u45, pct: calcPct(u45, total) },
    },
    ambasMarcam: {
      sim: { qtd: bttsSim, pct: calcPct(bttsSim, total) },
      nao: { qtd: bttsNao, pct: calcPct(bttsNao, total) },
    },
  };
};*/

const calcularModeloPeriodo = (matriz: number[][]): BlocoMercadoPeriodo => {
  let soma = 0;
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 10; j++) {
      soma += matriz[i][j];
    }
  }

  let vit = 0, emp = 0, der = 0;
  let o05 = 0,
    u05 = 0,
    o15 = 0,
    u15 = 0,
    o25 = 0,
    u25 = 0,
    o35 = 0,
    u35 = 0,
    o45 = 0,
    u45 = 0;
  let bttsSim = 0, bttsNao = 0;

  if (soma > 0) {
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 10; j++) {
        const prob = matriz[i][j] / soma;

        if (i > j) vit += prob;
        else if (i === j) emp += prob;
        else der += prob;

        const totGolos = i + j;
        if (totGolos > 0.5) o05 += prob;
        else u05 += prob;
        if (totGolos > 1.5) o15 += prob;
        else u15 += prob;
        if (totGolos > 2.5) o25 += prob;
        else u25 += prob;
        if (totGolos > 3.5) o35 += prob;
        else u35 += prob;
        if (totGolos > 4.5) o45 += prob;
        else u45 += prob;

        if (i > 0 && j > 0) bttsSim += prob;
        else bttsNao += prob;
      }
    }
  }

  const toFixedPct = (val: number) => Number((val * 100).toFixed(2));

  return {
    total_jogos: soma > 0 ? 100 : 0,
    mercado1X2: {
      vitoria_casa: { qtd: 0, pct: toFixedPct(vit) },
      empate: { qtd: 0, pct: toFixedPct(emp) },
      vitoria_fora: { qtd: 0, pct: toFixedPct(der) },
    },
    underOver: {
      o05: { qtd: 0, pct: toFixedPct(o05) },
      u05: { qtd: 0, pct: toFixedPct(u05) },
      o15: { qtd: 0, pct: toFixedPct(o15) },
      u15: { qtd: 0, pct: toFixedPct(u15) },
      o25: { qtd: 0, pct: toFixedPct(o25) },
      u25: { qtd: 0, pct: toFixedPct(u25) },
      o35: { qtd: 0, pct: toFixedPct(o35) },
      u35: { qtd: 0, pct: toFixedPct(u35) },
      o45: { qtd: 0, pct: toFixedPct(o45) },
      u45: { qtd: 0, pct: toFixedPct(u45) },
    },
    ambasMarcam: {
      sim: { qtd: 0, pct: toFixedPct(bttsSim) },
      nao: { qtd: 0, pct: toFixedPct(bttsNao) },
    },
  };
};

export const calcularEstatisticasMercado = (
  jogosLista: JogoSimples[],
  equipa1_id: number,
  equipa2_id: number,
): RespostaAnaliseMercado => {
  const campTR: Array<{ marcados: number; sofridos: number }> = [];
  const campINT: Array<{ marcados: number; sofridos: number }> = [];
  const camp2P: Array<{ marcados: number; sofridos: number }> = [];

  /*const eq1TR: Array<{ marcados: number; sofridos: number }> = [];
  const eq1INT: Array<{ marcados: number; sofridos: number }> = [];
  const eq12P: Array<{ marcados: number; sofridos: number }> = [];

  const eq2TR: Array<{ marcados: number; sofridos: number }> = [];
  const eq2INT: Array<{ marcados: number; sofridos: number }> = [];
  const eq22P: Array<{ marcados: number; sofridos: number }> = [];*/

  const eq1CasaTR: Array<{ marcados: number; sofridos: number }> = [];
  const eq1CasaINT: Array<{ marcados: number; sofridos: number }> = [];
  const eq1Casa2P: Array<{ marcados: number; sofridos: number }> = [];

  const eq2ForaTR: Array<{ marcados: number; sofridos: number }> = [];
  const eq2ForaINT: Array<{ marcados: number; sofridos: number }> = [];
  const eq2Fora2P: Array<{ marcados: number; sofridos: number }> = [];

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

    campTR.push({ marcados: gtr1, sofridos: gtr2 });
    campINT.push({ marcados: gint1, sofridos: gint2 });
    camp2P.push({ marcados: g2p1, sofridos: g2p2 });

    if (j.equipa1_id === equipa1_id) {
      /*eq1TR.push({ marcados: gtr1, sofridos: gtr2 });
      eq1INT.push({ marcados: gint1, sofridos: gint2 });
      eq12P.push({ marcados: g2p1, sofridos: g2p2 });*/

      eq1CasaTR.push({ marcados: gtr1, sofridos: gtr2 });
      eq1CasaINT.push({ marcados: gint1, sofridos: gint2 });
      eq1Casa2P.push({ marcados: g2p1, sofridos: g2p2 });
    } else if (j.equipa2_id === equipa1_id) {
      eq1CasaTR.push({ marcados: gtr2, sofridos: gtr1 });
      eq1CasaINT.push({ marcados: gint2, sofridos: gint1 });
      eq1Casa2P.push({ marcados: g2p2, sofridos: g2p1 });
    }
      /*eq1TR.push({ marcados: gtr2, sofridos: gtr1 });
      eq1INT.push({ marcados: gint2, sofridos: gint1 });
      eq12P.push({ marcados: g2p2, sofridos: g2p1 });
    }*/

    if (j.equipa1_id === equipa2_id) {
      eq2ForaTR.push({ marcados: gtr1, sofridos: gtr2 });
      eq2ForaINT.push({ marcados: gint1, sofridos: gint2 });
      eq2Fora2P.push({ marcados: g2p1, sofridos: g2p2 });
    }
      /*eq2TR.push({ marcados: gtr1, sofridos: gtr2 });
      eq2INT.push({ marcados: gint1, sofridos: gint2 });
      eq22P.push({ marcados: g2p1, sofridos: g2p2 });
    }*/ else if (j.equipa2_id === equipa2_id) {
      /*eq2TR.push({ marcados: gtr2, sofridos: gtr1 });
      eq2INT.push({ marcados: gint2, sofridos: gint1 });
      eq22P.push({ marcados: g2p2, sofridos: g2p1 });*/

      eq2ForaTR.push({ marcados: gtr2, sofridos: gtr1 });
      eq2ForaINT.push({ marcados: gint2, sofridos: gint1 });
      eq2Fora2P.push({ marcados: g2p2, sofridos: g2p1 });
    }
  }

  const matrizes = calcularMatrizGolos(jogosLista, equipa1_id, equipa2_id);
  const m3x10x10 = calcularMatriz3x10x10(
    matrizes.campeonato.matriz6x10,
    matrizes.equipa1.matriz6x10,
    matrizes.equipa2.matriz6x10,
  );

  const modeloBloco: BlocoMercado = {
    TR: calcularModeloPeriodo(m3x10x10.TR),
    INT: calcularModeloPeriodo(m3x10x10.INT),
    "2P": calcularModeloPeriodo(m3x10x10["2P"]),
  };

  return {
    campeonato: {
      TR: processarPeriodo(campTR),
      INT: processarPeriodo(campINT),
      "2P": processarPeriodo(camp2P),
    },
    /*equipa1: {
      TR: processarPeriodo(eq1TR),
      INT: processarPeriodo(eq1INT),
      "2P": processarPeriodo(eq12P),
    },
    equipa2: {
      TR: processarPeriodoEquipaFora(eq2TR),
      INT: processarPeriodoEquipaFora(eq2INT),
      "2P": processarPeriodoEquipaFora(eq22P),
    },*/
    equipa1_casa: {
      TR: processarPeriodo(eq1CasaTR),
      INT: processarPeriodo(eq1CasaINT),
      "2P": processarPeriodo(eq1Casa2P),
    },
    equipa2_fora: {
      TR: processarPeriodo(eq2ForaTR),
      INT: processarPeriodo(eq2ForaINT),
      "2P": processarPeriodo(eq2Fora2P),
      /*TR: processarPeriodoEquipaFora(eq2ForaTR),
      INT: processarPeriodoEquipaFora(eq2ForaINT),
      "2P": processarPeriodoEquipaFora(eq2Fora2P),*/
    },
    modelo: modeloBloco,
  };
};

export const getAnaliseMercado = async (
  epoca_id: number,
  campeonato_id: number,
  equipa1_id: number,
  equipa2_id: number,
): Promise<RespostaAnaliseMercado> => {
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

  return calcularEstatisticasMercado(listaJogos, equipa1_id, equipa2_id);
};
