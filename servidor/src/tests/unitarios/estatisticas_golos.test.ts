import { assertEquals } from "@std/assert";
import {
  calcularMatrizGolos,
  calcularSomasGolos,
} from "../../services/estatisticas.service.ts";

Deno.test("EP-52 - estatisticas.service - calcularMatrizGolos deve inicializar matrizes 10x10 vazias para dados sem jogos", () => {
  const result = calcularMatrizGolos([], 1, 2);

  // Verificar estrutura dos 3 blocos
  assertEquals(Array.isArray(result.campeonato.TR), true);
  assertEquals(result.campeonato.TR.length, 10);
  assertEquals(result.campeonato.TR[0].length, 10);

  assertEquals(Array.isArray(result.equipa1.TR), true);
  assertEquals(Array.isArray(result.equipa2.TR), true);

  // Garantir que todos os valores estão a 0 quando não há jogos
  assertEquals(result.campeonato.TR[0][0], 0);
  assertEquals(result.equipa1.INT[0][0], 0);
  assertEquals(result.equipa2["2P"][0][0], 0);
});

Deno.test("EP-52 - estatisticas.service - calcularMatrizGolos deve contabilizar jogos em casa e fora para ambas as equipas", () => {
  const jogosMock = [
    {
      id: 1,
      campeonato_id: 1,
      epoca_id: 1,
      equipa1_id: 10,
      equipa2_id: 20,
      gtr1: 3,
      gtr2: 1,
      gint1: 2,
      gint2: 0,
    },
    {
      id: 2,
      campeonato_id: 1,
      epoca_id: 1,
      equipa1_id: 40,
      equipa2_id: 10, // Equipa 10 joga Fora
      gtr1: 0,
      gtr2: 2,
      gint1: 0,
      gint2: 1,
    },
    {
      id: 3,
      campeonato_id: 1,
      epoca_id: 1,
      equipa1_id: 20, // Equipa 20 joga Casa
      equipa2_id: 30,
      gtr1: 4,
      gtr2: 0,
      gint1: 1,
      gint2: 0,
    },
  ];

  const res = calcularMatrizGolos(jogosMock, 10, 20);

  // Jogo 1 (10 vs 20): Equipa 10 joga Casa (3-1) -> equipa1.TR[3][1] = 1
  // Jogo 2 (40 vs 10): Equipa 10 joga Fora (0-2) -> Marcados = 2, Sofridos = 0 -> equipa1.TR[2][0] = 1
  assertEquals(res.equipa1.TR[3][1], 1);
  assertEquals(res.equipa1.TR[2][0], 1);

  // Jogo 1 (10 vs 20): Equipa 20 joga Fora (3-1) -> Marcados = 1, Sofridos = 3 -> equipa2.TR[1][3] = 1
  // Jogo 3 (20 vs 30): Equipa 20 joga Casa (4-0) -> Marcados = 4, Sofridos = 0 -> equipa2.TR[4][0] = 1
  assertEquals(res.equipa2.TR[1][3], 1);
  assertEquals(res.equipa2.TR[4][0], 1);
});

Deno.test("EP-51 - estatisticas.service - calcularSomasGolos deve calcular corretamente a soma de golos e a 2ª Parte (TR - INT)", () => {
  const jogosMock = [
    {
      id: 1,
      campeonato_id: 1,
      epoca_id: 1,
      equipa1_id: 10,
      equipa2_id: 20,
      gtr1: 3,
      gtr2: 1,
      gint1: 2,
      gint2: 0,
    },
    {
      id: 2,
      campeonato_id: 1,
      epoca_id: 1,
      equipa1_id: 40,
      equipa2_id: 10, // Equipa 10 joga Fora (0-2)
      gtr1: 0,
      gtr2: 2,
      gint1: 0,
      gint2: 1,
    },
  ];

  const somas = calcularSomasGolos(jogosMock, 10, 20);

  // Equipa 10:
  // Jogo 1 (Casa): TR 3-1, INT 2-0, 2P (3-2)-(1-0) = 1-1
  // Jogo 2 (Fora): TR 2-0, INT 1-0, 2P (2-1)-(0-0) = 1-0
  // Totais TR Equipa 10: Marcados 3+2 = 5, Sofridos 1+0 = 1
  // Totais INT Equipa 10: Marcados 2+1 = 3, Sofridos 0+0 = 0
  // Totais 2P Equipa 10: Marcados 1+1 = 2, Sofridos 1+0 = 1
  assertEquals(somas.equipa1.TR.marcados, 5);
  assertEquals(somas.equipa1.TR.sofridos, 1);
  assertEquals(somas.equipa1.INT.marcados, 3);
  assertEquals(somas.equipa1.INT.sofridos, 0);
  assertEquals(somas.equipa1["2P"].marcados, 2);
  assertEquals(somas.equipa1["2P"].sofridos, 1);
});
