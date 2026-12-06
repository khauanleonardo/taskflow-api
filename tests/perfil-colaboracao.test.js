// tests/perfil-colaboracao.test.js
// Testa as rotas novas (perfil, presença, comentários e checklist) SEM banco:
// os models são trocados por dublês com jest.mock, como no Dia 4.

const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/models/perfil.model');
jest.mock('../src/models/colaboracao.model');
jest.mock('../src/models/tarefa.model');

const perfilModel = require('../src/models/perfil.model');
const colaboracaoModel = require('../src/models/colaboracao.model');
const Tarefa = require('../src/models/tarefa.model');
const app = require('../app');

// Token de um usuário de teste (id 1)
const token = jwt.sign(
  { id: 1, nome: 'Teste' },
  process.env.JWT_SECRET || 'taskflow_chave_secreta_senai_uc12'
);
const auth = { Authorization: `Bearer ${token}` };

beforeEach(() => {
  jest.clearAllMocks();
  Tarefa.buscarPorId.mockResolvedValue({ id: 5, texto: 'Tarefa' });
});

describe('Perfil e presença', () => {
  test('GET /usuarios/perfis devolve a lista com online', async () => {
    perfilModel.listarPublicos.mockResolvedValue([{ usuario_id: 1, foto: null, cargo: 'Dev', online: true }]);
    const resposta = await request(app).get('/usuarios/perfis').set(auth);
    expect(resposta.status).toBe(200);
    expect(resposta.body[0].online).toBe(true);
  });

  test('PUT /usuarios/me/perfil salva as preferências do usuário do token', async () => {
    perfilModel.salvar.mockResolvedValue({ usuario_id: 1, preferencias: { tema: 'light' } });
    const resposta = await request(app)
      .put('/usuarios/me/perfil')
      .set(auth)
      .send({ preferencias: { tema: 'light' } });
    expect(resposta.status).toBe(200);
    expect(perfilModel.salvar).toHaveBeenCalledWith(1, expect.objectContaining({ preferencias: { tema: 'light' } }));
  });

  test('PUT /usuarios/me/perfil recusa foto que não é imagem', async () => {
    const resposta = await request(app).put('/usuarios/me/perfil').set(auth).send({ foto: 'abc' });
    expect(resposta.status).toBe(400);
    expect(perfilModel.salvar).not.toHaveBeenCalled();
  });

  test('POST e DELETE /usuarios/me/presenca marcam online e offline', async () => {
    perfilModel.marcarPresenca.mockResolvedValue();
    expect((await request(app).post('/usuarios/me/presenca').set(auth).send({})).status).toBe(204);
    expect((await request(app).delete('/usuarios/me/presenca').set(auth)).status).toBe(204);
    expect(perfilModel.marcarPresenca).toHaveBeenNthCalledWith(1, 1, true);
    expect(perfilModel.marcarPresenca).toHaveBeenNthCalledWith(2, 1, false);
  });
});

describe('Comentários e checklist', () => {
  test('POST /tarefas/5/comentarios cria com o autor do token', async () => {
    colaboracaoModel.adicionarComentario.mockResolvedValue({ id: 9, texto: 'Oi', usuario_id: 1 });
    const resposta = await request(app).post('/tarefas/5/comentarios').set(auth).send({ texto: ' Oi ' });
    expect(resposta.status).toBe(201);
    expect(colaboracaoModel.adicionarComentario).toHaveBeenCalledWith({ tarefaId: 5, usuarioId: 1, texto: 'Oi' });
  });

  test('POST /tarefas/5/comentarios sem texto: 400', async () => {
    const resposta = await request(app).post('/tarefas/5/comentarios').set(auth).send({ texto: '' });
    expect(resposta.status).toBe(400);
  });

  test('comentário em tarefa que não existe: 404', async () => {
    Tarefa.buscarPorId.mockResolvedValue(null);
    const resposta = await request(app).get('/tarefas/999/comentarios').set(auth);
    expect(resposta.status).toBe(404);
  });

  test('PUT /tarefas/5/checklist/3 marca o item como concluído', async () => {
    colaboracaoModel.atualizarItem.mockResolvedValue({ id: 3, concluido: true });
    const resposta = await request(app).put('/tarefas/5/checklist/3').set(auth).send({ concluido: true });
    expect(resposta.status).toBe(200);
    expect(colaboracaoModel.atualizarItem).toHaveBeenCalledWith(
      expect.objectContaining({ tarefaId: 5, itemId: 3, concluido: true })
    );
  });

  test('PUT do checklist com concluido que não é booleano: 400', async () => {
    const resposta = await request(app).put('/tarefas/5/checklist/3').set(auth).send({ concluido: 'sim' });
    expect(resposta.status).toBe(400);
  });
});
