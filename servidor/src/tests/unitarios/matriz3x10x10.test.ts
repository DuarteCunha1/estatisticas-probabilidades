import { assertEquals } from "@std/assert";
import { calcularMatriz3x10x10 } from "../../services/estatisticas.service.ts";

Deno.test("EP-55 - estatisticas.service - calcularMatriz3x10x10 deve calcular a matriz apurada 3x10x10 com cruzamento direto (Eq1) e invertido (Eq2)", () => {
  const m6Camp = {
    MTR: [10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    STR: [8, 4, 0, 0, 0, 0, 0, 0, 0, 0],
    MINT: [6, 2, 0, 0, 0, 0, 0, 0, 0, 0],
    SINT: [5, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    M2P: [4, 3, 0, 0, 0, 0, 0, 0, 0, 0],
    S2P: [3, 3, 0, 0, 0, 0, 0, 0, 0, 0],
  };

  const m6Eq1 = {
    MTR: [5, 2, 0, 0, 0, 0, 0, 0, 0, 0],
    STR: [4, 2, 0, 0, 0, 0, 0, 0, 0, 0],
    MINT: [3, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    SINT: [2, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    M2P: [2, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    S2P: [2, 1, 0, 0, 0, 0, 0, 0, 0, 0],
  };

  const m6Eq2 = {
    MTR: [4, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    STR: [3, 2, 0, 0, 0, 0, 0, 0, 0, 0],
    MINT: [2, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    SINT: [3, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    M2P: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    S2P: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
  };

  const res = calcularMatriz3x10x10(m6Camp, m6Eq1, m6Eq2);

  // Verificar presença dos 3 blocos 10x10 (TR, INT, 2P)
  assertEquals(Array.isArray(res.TR), true);
  assertEquals(res.TR.length, 10);
  assertEquals(res.TR[0].length, 10);

  assertEquals(Array.isArray(res.INT), true);
  assertEquals(res.INT.length, 10);

  assertEquals(Array.isArray(res["2P"]), true);
  assertEquals(res["2P"].length, 10);

  // Cálculos esperados para MTR e STR final para g=0:
  // Eq1 MTR[0] ajustado = 5 / 10 = 0.5
  // Eq2 STR[0] ajustado = 3 / 10 (STR Eq2 / MTR Camp) = 3 / 10 = 0.3
  // MTR_final[0] = MTR_Camp[0] * Eq1_MTR[0] * Eq2_STR[0] = 10 * 0.5 * 0.3 = 1.5

  // Eq1 STR[0] ajustado = 4 / 8 = 0.5
  // Eq2 MTR[0] ajustado = 4 / 8 (MTR Eq2 / STR Camp) = 4 / 8 = 0.5
  // STR_final[0] = STR_Camp[0] * Eq1_STR[0] * Eq2_MTR[0] = 8 * 0.5 * 0.5 = 2.0

  // TR[0][0] = MTR_final[0] * STR_final[0] = 1.5 * 2.0 = 3.0
  assertEquals(res.TR[0][0], 3.0);
});

Deno.test("EP-55 - estatisticas.service - tratamento de divisão por zero deve retornar 0", () => {
  const m6Camp = {
    MTR: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    STR: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    MINT: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    SINT: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    M2P: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    S2P: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };

  const m6Eq1 = {
    MTR: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    STR: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    MINT: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    SINT: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    M2P: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    S2P: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };

  const m6Eq2 = {
    MTR: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    STR: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    MINT: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    SINT: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    M2P: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    S2P: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };

  const res = calcularMatriz3x10x10(m6Camp, m6Eq1, m6Eq2);

  // Sem erro de Infinity / NaN, devendo resultar em 0
  assertEquals(res.TR[0][0], 0);
  assertEquals(res.INT[0][0], 0);
  assertEquals(res["2P"][0][0], 0);
});
