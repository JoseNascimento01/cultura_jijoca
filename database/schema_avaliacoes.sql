-- =============================================================================
-- Sistema de Avaliação — Mapa Cultural de Jijoca de Jericoacoara
-- Modelo relacional equivalente às coleções do backend de desenvolvimento
-- (frontend/server/reviewsBackend.mjs -> admin-db.json). Use este script ao
-- migrar a API para PHP + banco relacional (MySQL/PostgreSQL).
-- =============================================================================

CREATE TABLE avaliacoes_entidades (
  id              BIGINT PRIMARY KEY AUTO_INCREMENT,
  entidade_tipo   VARCHAR(10)  NOT NULL CHECK (entidade_tipo IN ('agente','evento','espaco','projeto')),
  entidade_id     VARCHAR(40)  NOT NULL,
  usuario_id      VARCHAR(40)  NOT NULL,
  nota            TINYINT      NOT NULL CHECK (nota BETWEEN 1 AND 5),
  comentario      VARCHAR(500) NOT NULL DEFAULT '',
  status          VARCHAR(10)  NOT NULL DEFAULT 'aprovada' CHECK (status IN ('aprovada','pendente','oculta')),
  criado_em       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- 1 avaliação por usuário por entidade
  CONSTRAINT uq_avaliacao_usuario UNIQUE (entidade_tipo, entidade_id, usuario_id)
);
CREATE INDEX idx_avaliacoes_entidade ON avaliacoes_entidades (entidade_tipo, entidade_id, status);

CREATE TABLE edital_criterios (
  id               BIGINT PRIMARY KEY AUTO_INCREMENT,
  oportunidade_id  VARCHAR(40)   NOT NULL,
  nome             VARCHAR(80)   NOT NULL,
  descricao        VARCHAR(300)  NOT NULL DEFAULT '',
  peso             DECIMAL(6,2)  NOT NULL CHECK (peso > 0),
  nota_maxima      DECIMAL(6,2)  NOT NULL DEFAULT 10 CHECK (nota_maxima > 0),
  ordem            SMALLINT      NOT NULL DEFAULT 0
);
CREATE INDEX idx_criterios_oportunidade ON edital_criterios (oportunidade_id, ordem);

CREATE TABLE inscricoes (
  id               VARCHAR(40) PRIMARY KEY,
  oportunidade_id  VARCHAR(40) NOT NULL,
  usuario_id       VARCHAR(40) NOT NULL,
  status           VARCHAR(20) NOT NULL DEFAULT 'Enviada',
  status_final     VARCHAR(12) NULL CHECK (status_final IN ('Selecionado','Suplente','Inabilitado')),
  criado_em        TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_inscricao_usuario UNIQUE (oportunidade_id, usuario_id)
);

CREATE TABLE inscricao_avaliacoes (
  id               BIGINT PRIMARY KEY AUTO_INCREMENT,
  inscricao_id     VARCHAR(40)  NOT NULL REFERENCES inscricoes (id),
  avaliador_id     VARCHAR(40)  NOT NULL,
  parecer_tecnico  TEXT         NOT NULL,
  status_parecer   VARCHAR(20)  NULL CHECK (status_parecer IN ('Habilitado','Inabilitado','Recomendado','Não Recomendado')),
  nota_final       DECIMAL(5,2) NOT NULL DEFAULT 0,
  concluida        BOOLEAN      NOT NULL DEFAULT FALSE,
  criado_em        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_parecerista_inscricao UNIQUE (inscricao_id, avaliador_id)
);

CREATE TABLE inscricao_avaliacao_notas (
  id                      BIGINT PRIMARY KEY AUTO_INCREMENT,
  inscricao_avaliacao_id  BIGINT       NOT NULL REFERENCES inscricao_avaliacoes (id) ON DELETE CASCADE,
  criterio_id             BIGINT       NOT NULL REFERENCES edital_criterios (id),
  nota                    DECIMAL(6,2) NOT NULL,
  CONSTRAINT uq_nota_criterio UNIQUE (inscricao_avaliacao_id, criterio_id)
);

-- Nota final ponderada (escala 0–10):
--   nota_final = SUM(nota / nota_maxima * peso) / SUM(peso) * 10
