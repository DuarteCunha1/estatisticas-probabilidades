import { assertEquals } from "@std/assert";
import { getHomeDefaults } from "../../services/home.service.ts";

Deno.test("Unitário > Serviço de Defaults da Homepage (EP-103)", async (t) => {
  await t.step("Deve existir a função getHomeDefaults", () => {
    assertEquals(typeof getHomeDefaults, "function");
  });
});
