// src/controllers/colaboracao.controller.js
// Comentários e checklist de uma tarefa (modal "Detalhes da tarefa" do front).
// Todas as rotas ficam em /tarefas/:id/... e exigem token (autenticar).

const colaboracaoModel = require('../models/colaboracao.model');
const Tarefa = require('../models/tarefa.model');
const criarErro = require('../utils/criarErro');

// Lê um número inteiro positivo dos parâmetros da URL
function inteiro(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

// Confere se a tarefa existe antes de mexer nos comentários/checklist dela
async function tarefaExiste(id) {
  const tarefa = await Tarefa.buscarPorId(id);
  return Boolean(tarefa);
}

const colaboracaoController = {
  // ---------- Comentários ----------

  // GET /tarefas/:id/comentarios
  async listarComentarios(req, res, next) {
    try {
      const tarefaId = inteiro(req.params.id);
      if (!(await tarefaExiste(tarefaId))) return next(criarErro(404, 'Tarefa não encontrada'));
      const comentarios = await colaboracaoModel.listarComentarios(tarefaId);
      return res.status(200).json(comentarios);
    } catch (err) {
      return next(err);
    }
  },

  // POST /tarefas/:id/comentarios  { texto }
  async adicionarComentario(req, res, next) {
    try {
      const tarefaId = inteiro(req.params.id);
      const usuarioId = inteiro(req.usuario?.id);
      const texto = String(req.body?.texto || '').trim();

      if (!texto) return next(criarErro(400, 'Dados inválidos', ["O campo 'texto' é obrigatório"]));
      if (texto.length > 1000) return next(criarErro(400, 'Dados inválidos', ['O comentário pode ter no máximo 1000 caracteres']));
      if (!usuarioId) return next(criarErro(401, 'Usuário do token inválido'));
      if (!(await tarefaExiste(tarefaId))) return next(criarErro(404, 'Tarefa não encontrada'));

      const comentario = await colaboracaoModel.adicionarComentario({ tarefaId, usuarioId, texto });
      return res.status(201).json(comentario);
    } catch (err) {
      return next(err);
    }
  },

  // DELETE /tarefas/:id/comentarios/:comentarioId  (só o autor)
  async removerComentario(req, res, next) {
    try {
      const removido = await colaboracaoModel.removerComentario({
        tarefaId: inteiro(req.params.id),
        comentarioId: inteiro(req.params.comentarioId),
        usuarioId: inteiro(req.usuario?.id),
      });
      if (!removido) return next(criarErro(404, 'Comentário não encontrado ou não é seu'));
      return res.status(204).send();
    } catch (err) {
      return next(err);
    }
  },

  // ---------- Checklist ----------

  // GET /tarefas/:id/checklist
  async listarChecklist(req, res, next) {
    try {
      const tarefaId = inteiro(req.params.id);
      if (!(await tarefaExiste(tarefaId))) return next(criarErro(404, 'Tarefa não encontrada'));
      const itens = await colaboracaoModel.listarChecklist(tarefaId);
      return res.status(200).json(itens);
    } catch (err) {
      return next(err);
    }
  },

  // POST /tarefas/:id/checklist  { texto }
  async adicionarItem(req, res, next) {
    try {
      const tarefaId = inteiro(req.params.id);
      const texto = String(req.body?.texto || '').trim();
      if (!texto) return next(criarErro(400, 'Dados inválidos', ["O campo 'texto' é obrigatório"]));
      if (texto.length > 200) return next(criarErro(400, 'Dados inválidos', ['O item pode ter no máximo 200 caracteres']));
      if (!(await tarefaExiste(tarefaId))) return next(criarErro(404, 'Tarefa não encontrada'));

      const item = await colaboracaoModel.adicionarItem({ tarefaId, texto });
      return res.status(201).json(item);
    } catch (err) {
      return next(err);
    }
  },

  // PUT /tarefas/:id/checklist/:itemId  { texto?, concluido? }
  async atualizarItem(req, res, next) {
    try {
      const { texto, concluido } = req.body || {};
      if (texto !== undefined && !String(texto).trim()) {
        return next(criarErro(400, 'Dados inválidos', ["O campo 'texto' não pode ficar vazio"]));
      }
      if (concluido !== undefined && typeof concluido !== 'boolean') {
        return next(criarErro(400, 'Dados inválidos', ["O campo 'concluido' deve ser true ou false"]));
      }
      const item = await colaboracaoModel.atualizarItem({
        tarefaId: inteiro(req.params.id),
        itemId: inteiro(req.params.itemId),
        texto: texto !== undefined ? String(texto).trim() : undefined,
        concluido,
      });
      if (!item) return next(criarErro(404, 'Item do checklist não encontrado'));
      return res.status(200).json(item);
    } catch (err) {
      return next(err);
    }
  },

  // DELETE /tarefas/:id/checklist/:itemId
  async removerItem(req, res, next) {
    try {
      const removido = await colaboracaoModel.removerItem({
        tarefaId: inteiro(req.params.id),
        itemId: inteiro(req.params.itemId),
      });
      if (!removido) return next(criarErro(404, 'Item do checklist não encontrado'));
      return res.status(204).send();
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = colaboracaoController;
