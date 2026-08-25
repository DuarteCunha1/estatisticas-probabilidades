CREATE TABLE "jogos" (
	"id" serial PRIMARY KEY NOT NULL,
	"data_jogo" date NOT NULL,
	"epoca_id" integer NOT NULL,
	"pais_id" integer NOT NULL,
	"campeonato_id" integer NOT NULL,
	"equipa1_id" integer NOT NULL,
	"equipa2_id" integer NOT NULL,
	"gtr1" integer,
	"gtr2" integer,
	"gint1" integer,
	"gint2" integer
);
--> statement-breakpoint
ALTER TABLE "campeonatos" DROP CONSTRAINT "campeonatos_pais_id_paises_id_fk";
--> statement-breakpoint
ALTER TABLE "equipas" DROP CONSTRAINT "equipas_campeonato_id_campeonatos_id_fk";
--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "jogos_epoca_id_epocas_id_fk" FOREIGN KEY ("epoca_id") REFERENCES "public"."epocas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "jogos_pais_id_paises_id_fk" FOREIGN KEY ("pais_id") REFERENCES "public"."paises"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "jogos_campeonato_id_campeonatos_id_fk" FOREIGN KEY ("campeonato_id") REFERENCES "public"."campeonatos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "jogos_equipa1_id_equipas_id_fk" FOREIGN KEY ("equipa1_id") REFERENCES "public"."equipas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jogos" ADD CONSTRAINT "jogos_equipa2_id_equipas_id_fk" FOREIGN KEY ("equipa2_id") REFERENCES "public"."equipas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campeonatos" ADD CONSTRAINT "campeonatos_pais_id_paises_id_fk" FOREIGN KEY ("pais_id") REFERENCES "public"."paises"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipas" ADD CONSTRAINT "equipas_campeonato_id_campeonatos_id_fk" FOREIGN KEY ("campeonato_id") REFERENCES "public"."campeonatos"("id") ON DELETE restrict ON UPDATE no action;