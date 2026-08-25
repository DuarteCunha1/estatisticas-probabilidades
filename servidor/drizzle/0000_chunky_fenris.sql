CREATE TABLE "epocas" (
	"id" serial PRIMARY KEY NOT NULL,
	"epoca" varchar(9) NOT NULL,
	CONSTRAINT "epocas_epoca_unique" UNIQUE("epoca")
);
