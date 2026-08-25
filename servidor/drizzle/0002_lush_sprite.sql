CREATE TABLE "campeonatos" (
	"id" serial PRIMARY KEY NOT NULL,
	"campeonato" varchar(255) NOT NULL,
	"pais_id" integer NOT NULL,
	CONSTRAINT "campeonatos_campeonato_pais_id_unique" UNIQUE("campeonato","pais_id")
);
--> statement-breakpoint
ALTER TABLE "campeonatos" ADD CONSTRAINT "campeonatos_pais_id_paises_id_fk" FOREIGN KEY ("pais_id") REFERENCES "public"."paises"("id") ON DELETE no action ON UPDATE no action;