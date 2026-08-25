ALTER TABLE "utilizadores" DROP CONSTRAINT "nome_limpo_check";--> statement-breakpoint
ALTER TABLE "utilizadores" ADD CONSTRAINT "nome_limpo_check" CHECK ("utilizadores"."nome" = trim(regexp_replace("utilizadores"."nome", '\s+', ' ', 'g'))
      AND "utilizadores"."nome" !~ '(^\s|\s$|\s\s)'
    );