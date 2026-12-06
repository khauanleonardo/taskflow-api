// src/models/perfil.model.js
// Acesso ao banco para o perfil estendido de cada usuário:
// foto, cargo, preferências (configurações salvas) e presença online.

const pool = require('../database/db');
const garantirTabelasExtras = require('../database/tabelasExtras');

// Um usuário é considerado online se deu sinal de vida nos últimos 2 minutos
const MINUTOS_ONLINE = 2;

const perfilModel = {
  // Lista o perfil público de todos os usuários (sem preferências, que são privadas)
  async listarPublicos() {
    await garantirTabelasExtras();
    const resultado = await pool.query(
      `SELECT u.id AS usuario_id, p.foto, p.cargo,
              (p.ultimo_acesso IS NOT NULL
               AND p.ultimo_acesso > NOW() - ($1 || ' minutes')::interval) AS online
         FROM usuarios u
         LEFT JOIN usuarios_perfil p ON p.usuario_id = u.id
        ORDER BY u.id`,
      [String(MINUTOS_ONLINE)]
    );
    return resultado.rows;
  },

  // Perfil completo do próprio usuário (inclui as preferências)
  async buscarDoUsuario(usuarioId) {
    await garantirTabelasExtras();
    const resultado = await pool.query(
      'SELECT usuario_id, foto, cargo, preferencias FROM usuarios_perfil WHERE usuario_id = $1',
      [usuarioId]
    );
    return resultado.rows[0] || { usuario_id: usuarioId, foto: null, cargo: null, preferencias: {} };
  },

  // Cria ou atualiza só os campos enviados (foto, cargo e/ou preferencias)
  async salvar(usuarioId, { foto, cargo, preferencias }) {
    await garantirTabelasExtras();
    const resultado = await pool.query(
      `INSERT INTO usuarios_perfil (usuario_id, foto, cargo, preferencias)
       VALUES ($1, $2, $3, COALESCE($4::jsonb, '{}'::jsonb))
       ON CONFLICT (usuario_id) DO UPDATE SET
         foto          = CASE WHEN $5 THEN EXCLUDED.foto  ELSE usuarios_perfil.foto  END,
         cargo         = CASE WHEN $6 THEN EXCLUDED.cargo ELSE usuarios_perfil.cargo END,
         preferencias  = CASE WHEN $4::jsonb IS NULL THEN usuarios_perfil.preferencias ELSE $4::jsonb END,
         atualizado_em = NOW()
       RETURNING usuario_id, foto, cargo, preferencias`,
      [
        usuarioId,
        foto ?? null,
        cargo ?? null,
        preferencias ? JSON.stringify(preferencias) : null,
        foto !== undefined,
        cargo !== undefined,
      ]
    );
    return resultado.rows[0];
  },

  // Marca o usuário como online (agora) ou offline (null, ao sair da conta)
  async marcarPresenca(usuarioId, online) {
    await garantirTabelasExtras();
    await pool.query(
      `INSERT INTO usuarios_perfil (usuario_id, ultimo_acesso)
       VALUES ($1, CASE WHEN $2 THEN NOW() ELSE NULL END)
       ON CONFLICT (usuario_id) DO UPDATE SET
         ultimo_acesso = CASE WHEN $2 THEN NOW() ELSE NULL END`,
      [usuarioId, Boolean(online)]
    );
  },
};

module.exports = perfilModel;
