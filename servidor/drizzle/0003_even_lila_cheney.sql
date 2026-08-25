CREATE TABLE "equipas" (
	"id" serial PRIMARY KEY NOT NULL,
	"equipa" varchar(255) NOT NULL,
	"campeonato_id" integer NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	CONSTRAINT "equipas_equipa_campeonato_id_unique" UNIQUE("equipa","campeonato_id")
);
--> statement-breakpoint
ALTER TABLE "equipas" ADD CONSTRAINT "equipas_campeonato_id_campeonatos_id_fk" FOREIGN KEY ("campeonato_id") REFERENCES "public"."campeonatos"("id") ON DELETE no action ON UPDATE no action;