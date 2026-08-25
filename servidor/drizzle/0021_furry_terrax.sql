ALTER TABLE "utilizadores" DROP CONSTRAINT "utilizadores_email_unique";--> statement-breakpoint
ALTER TABLE "utilizadores" ADD COLUMN "tentativas_falhadas" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "utilizadores" ADD COLUMN "bloqueado_ate" timestamp;--> statement-breakpoint
ALTER TABLE "utilizadores" ADD COLUMN "ultimo_login" timestamp;--> statement-breakpoint
CREATE UNIQUE INDEX "utilizadores_email_unique_idx" ON "utilizadores" USING btree (lower("email"));--> statement-breakpoint
ALTER TABLE "utilizadores" ADD CONSTRAINT "email_valido_check" CHECK ("utilizadores"."email" ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$');--> statement-breakpoint
ALTER TABLE "utilizadores" ADD CONSTRAINT "email_sem_espacos_check" CHECK (position(' ' in "utilizadores"."email") = 0);--> statement-breakpoint
ALTER TABLE "utilizadores" ADD CONSTRAINT "nome_minimo_check" CHECK (length(trim("utilizadores"."nome")) >= 3);--> statement-breakpoint
ALTER TABLE "utilizadores" ADD CONSTRAINT "nome_limpo_check" CHECK ("utilizadores"."nome" = trim(regexp_replace("utilizadores"."nome", 's+', ' ', 'g')));--> statement-breakpoint
ALTER TABLE "utilizadores" ADD CONSTRAINT "password_segura_check" CHECK (length("utilizadores"."password") >= 40);--> statement-breakpoint
ALTER TABLE "utilizadores" ADD CONSTRAINT "tentativas_positivas_check" CHECK ("utilizadores"."tentativas_falhadas" >= 0);