ALTER TABLE "jogos" ADD CONSTRAINT "campos_golos_completos_check" CHECK (
        ("jogos"."gtr1" IS NULL AND "jogos"."gtr2" IS NULL AND "jogos"."gint1" IS NULL AND "jogos"."gint2" IS NULL) OR 
        ("jogos"."gtr1" IS NOT NULL AND "jogos"."gtr2" IS NOT NULL AND "jogos"."gint1" IS NOT NULL AND "jogos"."gint2" IS NOT NULL));