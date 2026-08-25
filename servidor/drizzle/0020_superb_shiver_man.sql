ALTER TABLE "jogos" DROP CONSTRAINT "coerencia_e_validade_golos_check";--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "campos_golos_completos_check" CHECK (
        ("jogos"."gtr1" IS NULL) = ("jogos"."gtr2" IS NULL) AND
        ("jogos"."gtr1" IS NULL) = ("jogos"."gint1" IS NULL) AND
        ("jogos"."gtr1" IS NULL) = ("jogos"."gint2" IS NULL));--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "golos_validos_check" CHECK (
        "jogos"."gtr1" >= 0 AND
        "jogos"."gtr2" >= 0 AND
        "jogos"."gint1" >= 0 AND
        "jogos"."gint2" >= 0);