const express = require('express');
const controller = require('../controllers/tarefas.controller');
const validar = require('../middlewares/validar.middleware');
const autenticar = require('../middlewares/autenticar');
const schemas = require('../schemas/schemas');
const colaboracao = require('../controllers/colaboracao.controller');

const router = express.Router();
const idValido = validar(schemas.id, 'params');
router.use(autenticar);
router.get('/', validar(schemas.filtroTarefas, 'query'), controller.listar);
router.post('/', validar(schemas.tarefa), controller.criar);
router.get('/:id', idValido, controller.buscarPorId);
router.put('/:id', idValido, validar(schemas.tarefaAtualizacao), controller.atualizar);
router.delete('/:id', idValido, controller.remover);
router.patch('/:id/avancar', idValido, controller.avancar);

// Comentários da equipe dentro da tarefa
router.get('/:id/comentarios', idValido, colaboracao.listarComentarios);
router.post('/:id/comentarios', idValido, colaboracao.adicionarComentario);
router.delete('/:id/comentarios/:comentarioId', idValido, colaboracao.removerComentario);

// Checklist de entrega da tarefa
router.get('/:id/checklist', idValido, colaboracao.listarChecklist);
router.post('/:id/checklist', idValido, colaboracao.adicionarItem);
router.put('/:id/checklist/:itemId', idValido, colaboracao.atualizarItem);
router.delete('/:id/checklist/:itemId', idValido, colaboracao.removerItem);
module.exports = router;
