-- Schema do Entrega Demo (SQLite). Recriado por `npm run db:reset`: apaga e cria tudo de novo.
PRAGMA foreign_keys = OFF;

DROP TABLE IF EXISTS pagamentos;
DROP TABLE IF EXISTS eventos_webhook;
DROP TABLE IF EXISTS itens_pedido;
DROP TABLE IF EXISTS pedidos;
DROP TABLE IF EXISTS pratos;
DROP TABLE IF EXISTS restaurantes;
DROP TABLE IF EXISTS usuarios;

PRAGMA foreign_keys = ON;

CREATE TABLE usuarios (
  id          INTEGER PRIMARY KEY,
  nome        TEXT    NOT NULL,
  email       TEXT    NOT NULL UNIQUE,
  senha_hash  TEXT    NOT NULL,
  papel       TEXT    NOT NULL CHECK (papel IN ('cliente', 'admin'))
);

CREATE TABLE restaurantes (
  id         INTEGER PRIMARY KEY,
  nome       TEXT    NOT NULL,
  descricao  TEXT    NOT NULL DEFAULT ''
);

CREATE TABLE pratos (
  id              INTEGER PRIMARY KEY,
  restaurante_id  INTEGER NOT NULL REFERENCES restaurantes(id),
  nome            TEXT    NOT NULL,
  descricao       TEXT    NOT NULL DEFAULT '',
  preco_centavos  INTEGER NOT NULL CHECK (preco_centavos > 0)
);

CREATE TABLE pedidos (
  id              INTEGER PRIMARY KEY,
  usuario_id      INTEGER NOT NULL REFERENCES usuarios(id),
  status          TEXT    NOT NULL CHECK (status IN ('aguardando_pagamento', 'pago', 'cancelado')),
  total_centavos  INTEGER NOT NULL CHECK (total_centavos >= 0),
  endereco        TEXT    NOT NULL,
  criado_em       TEXT    NOT NULL
);

CREATE INDEX idx_pedidos_usuario ON pedidos(usuario_id);

CREATE TABLE itens_pedido (
  id                       INTEGER PRIMARY KEY,
  pedido_id                INTEGER NOT NULL REFERENCES pedidos(id),
  prato_id                 INTEGER NOT NULL REFERENCES pratos(id),
  quantidade               INTEGER NOT NULL CHECK (quantidade > 0),
  preco_unitario_centavos  INTEGER NOT NULL CHECK (preco_unitario_centavos > 0)
);

CREATE INDEX idx_itens_pedido ON itens_pedido(pedido_id);

CREATE TABLE eventos_webhook (
  id           TEXT PRIMARY KEY,
  recebido_em  TEXT NOT NULL
);

-- Um registro por evento de pagamento processado pelo webhook (`app/api/webhooks/pagamento`).
-- Sem UNIQUE em evento_id de propósito: a idempotência é a falha F-04 (ver docs/falhas/F-04.md).
CREATE TABLE pagamentos (
  id              INTEGER PRIMARY KEY,
  pedido_id       INTEGER NOT NULL REFERENCES pedidos(id),
  evento_id       TEXT    NOT NULL,
  valor_centavos  INTEGER NOT NULL CHECK (valor_centavos >= 0),
  recebido_em     TEXT    NOT NULL
);

CREATE INDEX idx_pagamentos_pedido ON pagamentos(pedido_id);
