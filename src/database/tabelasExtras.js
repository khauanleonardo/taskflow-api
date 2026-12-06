// src/database/tabelasExtras.js
// Cria (uma única vez) as tabelas extras usadas pelas melhorias do TaskFlow:
//   - usuarios_perfil:   foto, cargo, preferências salvas e último acesso (online)
//   - tarefa_comentarios: comentários da equipe em cada tarefa
//   - tarefa_checklist:   itens do checklist de entrega de cada tarefa
// Usamos CREATE TABLE IF NOT EXISTS: se a tabela já existe, nada muda.
// Assim não é preciso rodar migração à mão no Neon.

const pool = require('./db');

// Guarda a promessa para criar as tabelas só na primeira chamada
let criacao = null;

function garantirTabelasExtras() {
  if (!criacao) {
    criacao = pool
      .query(`
        CREATE TABLE IF NOT EXISTS usuarios_perfil (
          usuario_id    INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
          foto          TEXT,
          cargo         VARCHAR(80),
          preferencias  JSONB NOT NULL DEFAULT '{}'::jsonb,
          ultimo_acesso TIMESTAMPTZ,
          atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS tarefa_comentarios (
          id         SERIAL PRIMARY KEY,
          tarefa_id  INTEGER NOT NULL REFERENCES tarefas(id) ON DELETE CASCADE,
          usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
          texto      TEXT NOT NULL,
          criado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_tarefa_comentarios_tarefa ON tarefa_comentarios(tarefa_id);

        CREATE TABLE IF NOT EXISTS tarefa_checklist (
          id         SERIAL PRIMARY KEY,
          tarefa_id  INTEGER NOT NULL REFERENCES tarefas(id) ON DELETE CASCADE,
          texto      VARCHAR(200) NOT NULL,
          concluido  BOOLEAN NOT NULL DEFAULT FALSE,
          ordem      INTEGER NOT NULL DEFAULT 0,
          criado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_tarefa_checklist_tarefa ON tarefa_checklist(tarefa_id);
      `)
      .catch((erro) => {
        // Se falhar, libera para tentar de novo na próxima requisição
        criacao = null;
        throw erro;
      });
  }
  return criacao;
}

module.exports = garantirTabelasExtras;
