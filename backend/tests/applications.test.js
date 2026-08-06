process.env.NODE_ENV = 'test';
const request = require('supertest');
const app = require('../server');
const { sequelize, Job } = require('../models');

let job, candidateToken, otherCandidateToken;

beforeAll(async () => {
  await sequelize.sync({ force: true });

  job = await Job.create({
    title: 'QA Engineer', type: 'Full-time', location: 'Sousse', description: 'Test things.', isActive: true,
  });

  const reg1 = await request(app).post('/api/auth/candidate/register').send({
    fullName: 'Applicant One', email: 'applicant1@test.com', password: 'password123',
  });
  candidateToken = reg1.body.token;

  const reg2 = await request(app).post('/api/auth/candidate/register').send({
    fullName: 'Applicant Two', email: 'applicant2@test.com', password: 'password123',
  });
  otherCandidateToken = reg2.body.token;
});

afterAll(async () => {
  await sequelize.close();
});

describe('POST /api/applications', () => {
  test('allows a guest (no auth) to apply', async () => {
    const res = await request(app)
      .post('/api/applications')
      .field('jobId', job.id)
      .field('fullName', 'Guest Applicant')
      .field('email', 'guest@test.com');
    expect(res.status).toBe(201);
    expect(res.body.application.candidateId).toBeNull();
  });

  test('links the application to a logged-in candidate', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${candidateToken}`)
      .field('jobId', job.id)
      .field('fullName', 'Applicant One')
      .field('email', 'applicant1@test.com');
    expect(res.status).toBe(201);
    expect(res.body.application.candidateId).not.toBeNull();
  });

  test('rejects a missing jobId', async () => {
    const res = await request(app)
      .post('/api/applications')
      .field('fullName', 'No Job')
      .field('email', 'nojob@test.com');
    expect(res.status).toBe(400);
  });

  test('rejects an invalid email', async () => {
    const res = await request(app)
      .post('/api/applications')
      .field('jobId', job.id)
      .field('fullName', 'Bad Email')
      .field('email', 'not-an-email');
    expect(res.status).toBe(400);
  });

  test('rejects a non-existent job', async () => {
    const res = await request(app)
      .post('/api/applications')
      .field('jobId', 999999)
      .field('fullName', 'Ghost Job')
      .field('email', 'ghost@test.com');
    expect(res.status).toBe(404);
  });
});

describe('GET /api/applications/me', () => {
  test('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/api/applications/me');
    expect(res.status).toBe(401);
  });

  test("returns only the logged-in candidate's own applications", async () => {
    const res = await request(app).get('/api/applications/me').set('Authorization', `Bearer ${candidateToken}`);
    expect(res.status).toBe(200);
    expect(res.body.applications.length).toBe(1);
    expect(res.body.applications[0].email).toBe('applicant1@test.com');
  });

  test('a candidate with no applications gets an empty list, not an error', async () => {
    const res = await request(app).get('/api/applications/me').set('Authorization', `Bearer ${otherCandidateToken}`);
    expect(res.status).toBe(200);
    expect(res.body.applications.length).toBe(0);
  });
});
