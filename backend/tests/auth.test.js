process.env.NODE_ENV = 'test';
const request = require('supertest');
const app = require('../server');
const { sequelize } = require('../models');

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Candidate auth', () => {
  const candidate = { fullName: 'Test Candidate', email: 'candidate1@test.com', password: 'password123' };

  test('registers a new candidate', async () => {
    const res = await request(app).post('/api/auth/candidate/register').send(candidate);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(candidate.email);
  });

  test('rejects duplicate email', async () => {
    const res = await request(app).post('/api/auth/candidate/register').send(candidate);
    expect(res.status).toBe(409);
  });

  test('rejects invalid email format', async () => {
    const res = await request(app).post('/api/auth/candidate/register').send({
      fullName: 'X', email: 'not-an-email', password: 'password123',
    });
    expect(res.status).toBe(400);
  });

  test('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/auth/candidate/login').send({
      email: candidate.email, password: candidate.password,
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('rejects wrong password', async () => {
    const res = await request(app).post('/api/auth/candidate/login').send({
      email: candidate.email, password: 'wrongpassword',
    });
    expect(res.status).toBe(401);
  });
});

describe('Protected /api/auth/me', () => {
  test('rejects requests with no token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('rejects an invalid token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });

  test('returns the user for a valid token', async () => {
    const login = await request(app).post('/api/auth/candidate/login').send({
      email: 'candidate1@test.com', password: 'password123',
    });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('candidate');
    expect(res.body.user.passwordHash).toBeUndefined();
  });
});
