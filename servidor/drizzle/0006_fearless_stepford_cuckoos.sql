ALTER TABLE "epocas" ADD CONSTRAINT "epoca_custom_check" CHECK ("epocas"."epoca" ~ '^[0-9]{4}/[0-9]{4}$' AND (
      split_part("epocas"."epoca", '/', 2)::integer = split_part("epocas"."epoca", '/', 1)::integer + 1
      OR
      split_part("epocas"."epoca", '/', 2)::integer = split_part("epocas"."epoca", '/', 1)::integer
      ));