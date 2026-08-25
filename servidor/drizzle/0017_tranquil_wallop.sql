ALTER TABLE "jogos" ADD CONSTRAINT "progressao_golos_check" CHECK (
        ("jogos"."gtr1" IS NULL OR "jogos"."gtr1" >= "jogos"."gint1") AND 
        ("jogos"."gtr2" IS NULL OR "jogos"."gtr2" >= "jogos"."gint2"));