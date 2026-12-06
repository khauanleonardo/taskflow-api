// src/models/colaboracao.model.js
// Acesso ao banco para o que a equipe faz DENTRO de uma tarefa:
// comentários e itens do checklist de entrega.

const pool = require('../database/db');
const garantirTabelasExtras = require('../database/tabelasExtras');

const colaboracaoModel = {
  // ---------- Comentários ----------

  // Lista os comentários da tarefa, do mais antigo para o mais novo, com o nome do autor
  async listarComentarios(tarefaId) {
    await garantirTabelasExtras();
    const resultado = await pool.query(
      `SELECT c.id, c.tarefa_id, c.usuario_id, c.texto, c.criado_em,
              u.nome AS autor_nome, u.email AS autor_email
         FROM tarefa_comentarios c
         JOIN usuarios u ON u.id = c.usuario_id
        WHERE c.tarefa_id = $1
        ORDER BY c.criado_em ASC, c.id ASC`,
      [tarefaId]
    );
    return resultado.rows;
  },

  async adicionarComentario({ tarefaId, usuarioId, texto }) {
    await garantirTabelasExtras();
    const inserido = await pool.query(
      `INSERT INTO tarefa_comentarios (tarefa_id, usuario_id, texto)
       VALUES ($1, $2, $3) RETURNING id`,
      [tarefaId, usuarioId, texto]
    );
    const resultado = await pool.query(
      `SELECT c.id, c.tarefa_id, c.usuario_id, c.texto, c.criado_em,
              u.nome AS autor_nome, u.email AS autor_email
         FROM tarefa_comentarios c
         JOIN usuarios u ON u.id = c.usuario_id
        WHERE c.id = $1`,
      [inserido.rows[0].id]
    );
    return resultado.rows[0];
  },

  // Só o autor apaga o próprio comentário (a condição usuario_id garante isso)
  async removerComentario({ tarefaId, comentarioId, usuarioId }) {
    await garantirTabelasExtras();
    const resultado = await pool.query(
      `DELETE FROM tarefa_comentarios
        WHERE id = $1 AND tarefa_id = $2 AND usuario_id = $3
        RETURNING id`,
      [comentarioId, tarefaId, usuarioId]
    );
    return resultado.rows[0] || null;
  },

  // ---------- Checklist ----------

  async listarChecklist(tarefaId) {
    await garantirTabelasExtras();
    const resultado = await pool.query(
      `SELECT id, tarefa_id, texto, concluido, ordem, criado_em
         FROM tarefa_checklist
        WHERE tarefa_id = $1
        ORDER BY ordem ASC, id ASC`,
      [tarefaId]
    );
    return resultado.rows;
  },

  async adicionarItem({ tarefaId, texto }) {
    await garantirTabelasExtras();
    const resultado = await pool.query(
      `INSERT INTO tarefa_checklist (tarefa_id, texto, ordem)
       VALUES ($1, $2, COALESCE((SELECT MAX(ordem) + 1 FROM tarefa_checklist WHERE tarefa_id = $1), 0))
       RETURNING id, tarefa_id, texto, concluido, ordem, criado_em`,
      [tarefaId, texto]
    );
    return resultado.rows[0];
  },

  // Atualiza texto e/ou concluido (só o que foi enviado)
  async atualizarItem({ tarefaId, itemId, texto, concluido }) {
    await garantirTabelasExtras();
    const resultado = await pool.query(
      `UPDATE tarefa_checklist SET
         texto     = COALESCE($3, texto),
         concluido = COALESCE($4, concluido)
       WHERE id = $1 AND tarefa_id = $2
       RETURNING id, tarefa_id, texto, concluido, ordem, criado_em`,
      [itemId, tarefaId, texto ?? null, typeof concluido === 'boolean' ? concluido : null]
    );
    return resultado.rows[0] || null;
  },

  async removerItem({ tarefaId, itemId }) {
    await garantirTabelasExtras();
    const resultado = await pool.query(
      'DELETE FROM tarefa_checklist WHERE id = $1 AND tarefa_id = $2 RETURNING id',
      [itemId, tarefaId]
    );
    return resultado.rows[0] || null;
  },
};

module.exports = colaboracaoModel;
