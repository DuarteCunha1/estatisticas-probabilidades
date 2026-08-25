ALTER TABLE "equipas" DROP CONSTRAINT "equipas_equipa_campeonato_id_unique";--> statement-breakpoint
ALTER TABLE "campeonatos" DROP CONSTRAINT "campeonato_format_check";--> statement-breakpoint
ALTER TABLE "equipas" ADD CONSTRAINT "equipa_campeonato_unique" UNIQUE("equipa","campeonato_id");--> statement-breakpoint
ALTER TABLE "campeonatos" ADD CONSTRAINT "campeonato_format_check" CHECK ("campeonatos"."campeonato" = lower(trim("campeonatos"."campeonato")) AND "campeonatos"."campeonato" ~ '^[a-zà-ÿ0-9]+( [a-zà-ÿ0-9]+)*$');--> statement-breakpoint
ALTER TABLE "equipas" ADD CONSTRAINT "equipa_format_check" CHECK ("equipas"."equipa" = lower(trim("equipas"."equipa")) AND "equipas"."equipa" ~ '^[a-zà-ÿ0-9]+( [a-zà-ÿ0-9]+)*$');