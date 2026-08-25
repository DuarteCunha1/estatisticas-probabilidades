CREATE TABLE "paises" (
	"id" serial PRIMARY KEY NOT NULL,
	"pais" varchar(255) NOT NULL,
	CONSTRAINT "paises_pais_unique" UNIQUE("pais")
);
