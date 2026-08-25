ALTER TABLE "jogos" DROP CONSTRAINT "coerencia_e_validade_golos_check";--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "coerencia_e_validade_golos_check" CHECK (
        (
          "jogos"."gtr1" IS NULL AND 
          "jogos"."gtr2" IS NULL AND 
          "jogos"."gint1" IS NULL AND 
          "jogos"."gint2" IS NULL
        ) OR (
          "jogos"."gtr1" >= 0 AND 
          "jogos"."gtr2" >= 0 AND 
          "jogos"."gint1" >= 0 AND 
          "jogos"."gint2" >= 0
        )
    );