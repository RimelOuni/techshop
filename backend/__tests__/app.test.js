import request from 'supertest';
import app from '../app.js';

describe('API de base', () => {
  test('GET /api/health renvoie status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('une route inconnue renvoie 404 avec un message', async () => {
    const res = await request(app).get('/api/route-inexistante');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Route introuvable.');
  });

  test("l'en-tête x-powered-by est désactivé", async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
