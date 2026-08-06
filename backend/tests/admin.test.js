process.env.NODE_ENV = 'test';
const request = require('supertest');
const app = require('../server');
const { sequelize, Client } = require('../models');
const bcrypt = require('bcrypt');

let recruiterToken, candidateToken, clientId;

beforeAll(async () => {
  await sequelize.sync({ force: true });

  const { Recruiter } = require('../models');
  const client = await Client.create({
    companyName: 'Acme Corp', email: 'acme@test.com', passwordHash: await bcrypt.hash('password123', 10),
  });
  clientId = client.id;

  await Recruiter.create({
    clientId, fullName: 'Admin Recruiter', email: 'admin-recruiter@test.com',
    passwordHash: await bcrypt.hash('password123', 10), title: 'HR',
  });

  const login = await request(app).post('/api/auth/recruiter/login').send({
    email: 'admin-recruiter@test.com', password: 'password123',
  });
  recruiterToken = login.body.token;

  const candReg = await request(app).post('/api/auth/candidate/register').send({
    fullName: 'Not Allowed', email: 'notallowed@test.com', password: 'password123',
  });
  candidateToken = candReg.body.token;
});

afterAll(async () => {
  await sequelize.close();
});

describe('Job CRUD', () => {
  let jobId;

  test('creates a job', async () => {
    const res = await request(app)
      .post('/api/recruiter/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ title: 'Test Role', type: 'Full-time', location: 'Sousse', description: 'A test job.' });
    expect(res.status).toBe(201);
    jobId = res.body.job.id;
  });

  test('a candidate cannot create a job', async () => {
    const res = await request(app)
      .post('/api/recruiter/jobs')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ title: 'Hack', type: 'Full-time', location: 'x', description: 'x' });
    expect(res.status).toBe(403);
  });

  test('edits a job', async () => {
    const res = await request(app)
      .patch(`/api/recruiter/jobs/${jobId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ title: 'Updated Title' });
    expect(res.status).toBe(200);
    expect(res.body.job.title).toBe('Updated Title');
  });

  test('deletes a job', async () => {
    const res = await request(app)
      .delete(`/api/recruiter/jobs/${jobId}`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(res.status).toBe(200);

    const check = await request(app).get(`/api/jobs/${jobId}`);
    expect(check.status).toBe(404);
  });

  test('a candidate cannot delete a job', async () => {
    const res = await request(app)
      .delete(`/api/recruiter/jobs/999`)
      .set('Authorization', `Bearer ${candidateToken}`);
    expect(res.status).toBe(403);
  });
});

describe('Partner CRUD', () => {
  let partnerId;

  test('creates a partner', async () => {
    const res = await request(app)
      .post('/api/recruiter/partners')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ name: 'Test Partner', website: 'https://example.com' });
    expect(res.status).toBe(201);
    partnerId = res.body.partner.id;
  });

  test('rejects a partner with no name', async () => {
    const res = await request(app)
      .post('/api/recruiter/partners')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ website: 'https://example.com' });
    expect(res.status).toBe(400);
  });

  test('edits a partner', async () => {
    const res = await request(app)
      .patch(`/api/recruiter/partners/${partnerId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ name: 'Renamed Partner' });
    expect(res.status).toBe(200);
    expect(res.body.partner.name).toBe('Renamed Partner');
  });

  test('deletes a partner', async () => {
    const res = await request(app)
      .delete(`/api/recruiter/partners/${partnerId}`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(res.status).toBe(200);

    const list = await request(app).get('/api/partners');
    expect(list.body.partners.find((p) => p.id === partnerId)).toBeUndefined();
  });
});

describe('Project CRUD', () => {
  let projectId;

  test('lists clients for the picker', async () => {
    const res = await request(app).get('/api/recruiter/clients').set('Authorization', `Bearer ${recruiterToken}`);
    expect(res.status).toBe(200);
    expect(res.body.clients.some((c) => c.companyName === 'Acme Corp')).toBe(true);
  });

  test('creates a project for a client', async () => {
    const res = await request(app)
      .post('/api/recruiter/projects')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ clientId, name: 'Test Project', description: 'A project.', status: 'planning' });
    expect(res.status).toBe(201);
    expect(res.body.project.client.companyName).toBe('Acme Corp');
    projectId = res.body.project.id;
  });

  test('rejects an unknown clientId', async () => {
    const res = await request(app)
      .post('/api/recruiter/projects')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ clientId: 999999, name: 'Ghost Project' });
    expect(res.status).toBe(400);
  });

  test('updates a project status', async () => {
    const res = await request(app)
      .patch(`/api/recruiter/projects/${projectId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'live' });
    expect(res.status).toBe(200);
    expect(res.body.project.status).toBe('live');
  });

  test('rejects an invalid status', async () => {
    const res = await request(app)
      .patch(`/api/recruiter/projects/${projectId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'not_a_status' });
    expect(res.status).toBe(400);
  });

  test('deletes a project', async () => {
    const res = await request(app)
      .delete(`/api/recruiter/projects/${projectId}`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(res.status).toBe(200);

    const list = await request(app).get('/api/projects');
    expect(list.body.projects.find((p) => p.id === projectId)).toBeUndefined();
  });
});
