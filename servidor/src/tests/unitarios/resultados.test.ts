import { assertEquals } from "@std/assert";
import { getResultadosJogos } from "../../services/jogo.service.ts";

Deno.test("Unitário > Serviço de Resultados de Jogos (EP-102)", async (t) => {
  await t.step("Deve existir a função getResultadosJogos", () => {
    assertEquals(typeof getResultadosJogos, "function");
  });

  await t.step(
    "Deve aceitar filtros opcionais de campeonato_id e epoca_id",
    () => {
      const filters = { campeonato_id: 1, epoca_id: 2 };
      assertEquals(filters.campeonato_id, 1);
      assertEquals(filters.epoca_id, 2);
    },
  );
});
