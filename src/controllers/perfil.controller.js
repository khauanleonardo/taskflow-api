// src/controllers/perfil.controller.js
// Rotas do perfil estendido: foto, cargo, preferências salvas e presença online.
// O usuário logado vem do token (req.usuario, preenchido pelo middleware autenticar).

const perfilModel = require('../models/perfil.model');
const criarErro = require('../utils/criarErro');

// Foto em base64 com no máximo ~1,5 MB de texto (o front já reduz para 256 px)
const TAMANHO_MAXIMO_FOTO = 1_500_000;

function idDoToken(req) {
  const id = Number(req.usuario?.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

const perfilController = {
  // GET /usuarios/perfis -> foto, cargo e online de todos (para avatares e bolinha verde)
  async listarPublicos(req, res, next) {
    try {
      const perfis = await perfilModel.listarPublicos();
      return res.status(200).json(perfis);
    } catch (err) {
      return next(err);
    }
  },

  // GET /usuarios/me/perfil -> perfil completo do usuário logado
  async meuPerfil(req, res, next) {
    try {
      const id = idDoToken(req);
      if (!id) return next(criarErro(401, 'Usuário do token inválido'));
      const perfil = await perfilModel.buscarDoUsuario(id);
      return res.status(200).json(perfil);
    } catch (err) {
      return next(err);
    }
  },

  // PUT /usuarios/me/perfil -> salva foto, cargo e/ou preferências
  async salvarMeuPerfil(req, res, next) {
    try {
      const id = idDoToken(req);
      if (!id) return next(criarErro(401, 'Usuário do token inválido'));

      const { foto, cargo, preferencias } = req.body || {};
      const erros = [];

      if (foto !== undefined && foto !== null) {
        if (typeof foto !== 'string' || !foto.startsWith('data:image/')) {
          erros.push("O campo 'foto' deve ser uma imagem em base64 (data:image/...)");
        } else if (foto.length > TAMANHO_MAXIMO_FOTO) {
          erros.push('A foto é grande demais. Use uma imagem menor.');
        }
      }
      if (cargo !== undefined && cargo !== null && (typeof cargo !== 'string' || cargo.length > 80)) {
        erros.push("O campo 'cargo' deve ser um texto de até 80 caracteres");
      }
      if (preferencias !== undefined && (typeof preferencias !== 'object' || Array.isArray(preferencias) || preferencias === null)) {
        erros.push("O campo 'preferencias' deve ser um objeto");
      }
      if (erros.length) return next(criarErro(400, 'Dados inválidos', erros));

      const salvo = await perfilModel.salvar(id, {
        foto,
        cargo: typeof cargo === 'string' ? cargo.trim() : cargo,
        preferencias,
      });
      return res.status(200).json(salvo);
    } catch (err) {
      return next(err);
    }
  },

  // POST /usuarios/me/presenca -> "estou online" (o front chama a cada 45 s)
  async marcarOnline(req, res, next) {
    try {
      const id = idDoToken(req);
      if (!id) return next(criarErro(401, 'Usuário do token inválido'));
      await perfilModel.marcarPresenca(id, true);
      return res.status(204).send();
    } catch (err) {
      return next(err);
    }
  },

  // DELETE /usuarios/me/presenca -> "saí da conta"
  async marcarOffline(req, res, next) {
    try {
      const id = idDoToken(req);
      if (!id) return next(criarErro(401, 'Usuário do token inválido'));
      await perfilModel.marcarPresenca(id, false);
      return res.status(204).send();
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = perfilController;
