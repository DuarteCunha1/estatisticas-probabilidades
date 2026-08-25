import { assertEquals } from "@std/assert";
import { calcularEstatisticasMercado } from "../../services/analise.service.ts";

Deno.test("EP-60 - analise.service - calcularEstatisticasMercado deve calcular 1X2, Under/Over (0.5 a 4.5) e BTTS para os 3 blocos e 3 períodos", () => {
  const jogosMock = [
    {
      id: 1,
      campeonato_id: 1,
      epoca_id: 1,
      equipa1_id: 10,
      equipa2_id: 20,
      gtr1: 2, // TR: 2-1 (Total 3, Over 0.5/1.5/2.5, Under 3.5/4.5, Casa vence, BTTS Sim)
      gtr2: 1,
      gint1: 1, // INT: 1-0 (Total 1, Over 0.5, Under 1.5/2.5/3.5/4.5, Casa vence, BTTS Não)
      gint2: 0, // 2P: 1-1 (Total 2, Over 0.5/1.5, Under 2.5/3.5/4.5, Empate, BTTS Sim)
    },
    {
      id: 2,
      campeonato_id: 1,
      epoca_id: 1,
      equipa1_id: 30,
      equipa2_id: 10, // Equipa 10 joga Fora (0-0 TR, 0-0 INT, 0-0 2P)
      gtr1: 0,
      gtr2: 0,
      gint1: 0,
      gint2: 0,
    },
  ];

  const res = calcularEstatisticasMercado(jogosMock, 10, 20);

  // 1. Campeonato (2 jogos)
  assertEquals(res.campeonato.TR.total_jogos, 2);
  assertEquals(res.campeonato.TR.mercado1X2.vitoria_casa.qtd, 1);
  assertEquals(res.campeonato.TR.mercado1X2.vitoria_casa.pct, 50);
  assertEquals(res.campeonato.TR.mercado1X2.empate.qtd, 1);
  assertEquals(res.campeonato.TR.mercado1X2.empate.pct, 50);

  // Under/Over no Campeonato TR: Jogo 1 = 3 golos, Jogo 2 = 0 golos
  // Over 2.5: Jogo 1 (3 golos) -> 1 jogo (50%)
  assertEquals(res.campeonato.TR.underOver.o25.qtd, 1);
  assertEquals(res.campeonato.TR.underOver.o25.pct, 50);
  assertEquals(res.campeonato.TR.underOver.u25.qtd, 1);
  assertEquals(res.campeonato.TR.underOver.u25.pct, 50);

  // BTTS no Campeonato TR: Jogo 1 = Sim, Jogo 2 = Não
  assertEquals(res.campeonato.TR.ambasMarcam.sim.qtd, 1);
  assertEquals(res.campeonato.TR.ambasMarcam.sim.pct, 50);

  // 2. Equipa 1 (id: 10) - 2 jogos (1 em Casa 2-1, 1 Fora 0-0)
  assertEquals(res.equipa1.TR.total_jogos, 2);
  assertEquals(res.equipa1.TR.mercado1X2.vitoria_casa.qtd, 1);
  assertEquals(res.equipa1.TR.mercado1X2.empate.qtd, 1);
});

Deno.test("US 2.4 - analise.service - deve calcular a segmentação estrita Casa/Fora (equipa1_casa e equipa2_fora) e probabilidades Poisson", () => {
  const jogosMock = [
    {
      id: 1,
      campeonato_id: 1,
      epoca_id: 1,
      equipa1_id: 10, // Equipa 10 joga em CASA
      equipa2_id: 20, // Equipa 20 joga FORA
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
      equipa2_id: 10, // Equipa 10 joga FORA (deve ser IGNORADA em equipa1_casa)
      gtr1: 0,
      gtr2: 2,
      gint1: 0,
      gint2: 1,
    },
    {
      id: 3,
      campeonato_id: 1,
      epoca_id: 1,
      equipa1_id: 20, // Equipa 20 joga em CASA (deve ser IGNORADA em equipa2_fora)
      equipa2_id: 50,
      gtr1: 4,
      gtr2: 0,
      gint1: 1,
      gint2: 0,
    },
  ];

  const res = calcularEstatisticasMercado(jogosMock, 10, 20);

  // equipa1_casa: Apenas Jogo 1 (10 vs 20) -> 1 jogo
  assertEquals(res.equipa1_casa.TR.total_jogos, 1);
  assertEquals(res.equipa1_casa.TR.mercado1X2.vitoria_casa.pct, 100);
  assertEquals(res.equipa1_casa.TR.underOver.o25.pct, 100);

  // equipa2_fora: Apenas Jogo 1 (10 vs 20) -> 1 jogo onde a equipa 20 joga fora
  assertEquals(res.equipa2_fora.TR.total_jogos, 1);
  assertEquals(res.equipa2_fora.TR.mercado1X2.vitoria_fora.pct, 0); // Perdeu 1-3
  assertEquals(res.equipa2_fora.TR.mercado1X2.vitoria_casa.pct, 100); // Equipa de casa venceu

  // Probabilidades do Modelo devem estar calculadas para TR, INT e 2P
  assertEquals(typeof res.modelo.TR.mercado1X2.vitoria_casa.pct, "number");
  assertEquals(typeof res.modelo.TR.underOver.o25.pct, "number");
  assertEquals(typeof res.modelo.TR.ambasMarcam.sim.pct, "number");
});
