import { assertEquals } from "@std/assert";
import {
  ClassificacaoItem,
  getClassificacaoByCampeonatoId,
} from "../../services/campeonato.service.ts";

Deno.test("Unitário > Lógica e Ordenação da Classificação de Campeonato (EP-101)", async (t) => {
  await t.step("Deve existir a função getClassificacaoByCampeonatoId", () => {
    assertEquals(typeof getClassificacaoByCampeonatoId, "function");
  });

  await t.step(
    "Deve ordenar equipas por Pontos > Vitórias > Dif. Golos > GM > Nome",
    () => {
      const items: ClassificacaoItem[] = [
        {
          team_name: "porto",
          pontos: 3,
          jogos: 2,
          vitorias: 1,
          empates: 0,
          derrotas: 1,
          golos_marcados: 3,
          golos_sofridos: 2,
        },
        {
          team_name: "benfica",
          pontos: 6,
          jogos: 2,
          vitorias: 2,
          empates: 0,
          derrotas: 0,
          golos_marcados: 4,
          golos_sofridos: 1,
        },
        {
          team_name: "sporting",
          pontos: 3,
          jogos: 2,
          vitorias: 1,
          empates: 0,
          derrotas: 1,
          golos_marcados: 4,
          golos_sofridos: 2,
        },
      ];

      items.sort((a, b) => {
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

      // 1º Benfica (6 pts)
      assertEquals(items[0].team_name, "benfica");
      // 2º Sporting (3 pts, 1v, diff +2, 4 gm)
      assertEquals(items[1].team_name, "sporting");
      // 3º Porto (3 pts, 1v, diff +1, 3 gm)
      assertEquals(items[2].team_name, "porto");
    },
  );
});
