CREATE INDEX "jogos_data_idx" ON "jogos" USING btree ("data_jogo");--> statement-breakpoint
CREATE INDEX "jogos_campeonato_epoca_idx" ON "jogos" USING btree ("campeonato_id","epoca_id");--> statement-breakpoint
CREATE INDEX "jogos_equipa1_idx" ON "jogos" USING btree ("equipa1_id");--> statement-breakpoint
CREATE INDEX "jogos_equipa2_idx" ON "jogos" USING btree ("equipa2_id");--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "jogo_unico_unique" UNIQUE("data_jogo","campeonato_id","equipa1_id","equipa2_id");--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "equipas_diferentes_check" CHECK ("jogos"."equipa1_id" <> "jogos"."equipa2_id");--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "golos_validos_check" CHECK (
        ("jogos"."gtr1" IS NULL OR "jogos"."gtr1" >= 0) AND 
        ("jogos"."gtr2" IS NULL OR "jogos"."gtr2" >= 0) AND
        ("jogos"."gint1" IS NULL OR "jogos"."gint1" >= 0) AND
        ("jogos"."gint2" IS NULL OR "jogos"."gint2" >= 0));--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "validacao_golos_check" CHECK (
        (("jogos"."gtr1" IS NULL OR "jogos"."gint1" IS NULL) OR "jogos"."gtr1" >= "jogos"."gint1") AND 
        (("jogos"."gtr2" IS NULL OR "jogos"."gint2" IS NULL) OR "jogos"."gtr2" >= "jogos"."gint2"));