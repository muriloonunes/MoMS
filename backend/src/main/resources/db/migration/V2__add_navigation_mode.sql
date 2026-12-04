-- Modo de navegação do visitante: trilha guiada ou exploração livre.
-- Nulo para eventos registrados antes desta migration.
ALTER TABLE interactions
    ADD COLUMN navigation_mode VARCHAR(20);

ALTER TABLE interactions
    ADD CONSTRAINT interactions_navigation_mode_check CHECK (
        navigation_mode IS NULL OR navigation_mode IN ('GUIDED', 'FREE')
    );
