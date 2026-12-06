const express = require('express');
const router = express.Router();
const controller = require('../controllers/usuarios.controller');
const validar = require('../middlewares/validar.middleware');
const schemas = require('../schemas/schemas');
const perfilController = require('../controllers/perfil.controller');

// Validação de ID na URL (Slide 21)
const idValido = validar(schemas.id, 'params');

// Perfil estendido e presença online.
// Ficam ANTES de '/:id', senão o Express acharia que "perfis" e "me" são um id.
router.get('/perfis', perfilController.listarPublicos);
router.get('/me/perfil', perfilController.meuPerfil);
router.put('/me/perfil', perfilController.salvarMeuPerfil);
router.post('/me/presenca', perfilController.marcarOnline);
router.delete('/me/presenca', perfilController.marcarOffline);

router.get('/', controller.listar);
router.post('/', validar(schemas.usuario), controller.criar);
router.get('/:id', idValido, controller.buscarPorId);
router.put('/:id', idValido, validar(schemas.usuario), controller.atualizar);
router.delete('/:id', idValido, controller.remover);

module.exports = router;
