process.env.NODE_ENV = 'test';
const request = require('supertest');
const app = require('../server');
const { sequelize, Job, Client, Recruiter } = require('../models');
const bcrypt = require('bcrypt');

let job, applicationId, recruiterToken, candidateToken, otherCandidateToken;

beforeAll(async () => {
  await sequelize.sync({ force: true });

  job = await Job.create({
    title: 'DevOps Engineer', type: 'Full-time', location: 'Sousse', description: 'Ship things.', isActive: true,
  });

  const client = await Client.create({
    companyName: 'Test Client Co', email: 'client@test.com', passwordHash: await bcrypt.hash('password123', 10),
  });
  await Recruiter.create({
    clientId: client.id, fullName: 'Recruiter Person', email: 'recruiter@test.com',
    passwordHash: await bcrypt.hash('password123', 10), title: 'HR',
  });

  const recruiterLogin = await request(app).post('/api/auth/recruiter/login').send({
    email: 'recruiter@test.com', password: 'password123',
  });
  recruiterToken = recruiterLogin.body.token;

  const candReg = await request(app).post('/api/auth/candidate/register').send({
    fullName: 'App Owner', email: 'appowner@test.com', password: 'password123',
  });
  candidateToken = candReg.body.token;

  const otherReg = await request(app).post('/api/auth/candidate/register').send({
    fullName: 'Not The Owner', email: 'notowner@test.com', password: 'password123',
  });
  otherCandidateToken = otherReg.body.token;

  const application = await request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${candidateToken}`)
    .field('jobId', job.id)
    .field('fullName', 'App Owner')
    .field('email', 'appowner@test.com');
  applicationId = application.body.application.id;
});

afterAll(async () => {
  await sequelize.close();
});

describe('Role protection on /api/recruiter/*', () => {
  test('blocks requests with no token', async () => {
    const res = await request(app).get('/api/recruiter/jobs');
    expect(res.status).toBe(401);
  });

  test('blocks a candidate token (wrong role)', async () => {
    const res = await request(app).get('/api/recruiter/jobs').set('Authorization', `Bearer ${candidateToken}`);
    expect(res.status).toBe(403);
  });

  test('allows a recruiter token', async () => {
    const res = await request(app).get('/api/recruiter/jobs').set('Authorization', `Bearer ${recruiterToken}`);
    expect(res.status).toBe(200);
  });
});

describe('Applicant status + notes', () => {
  test('updates application status', async () => {
    const res = await request(app)
      .patch(`/api/recruiter/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'screening' });
    expect(res.status).toBe(200);
    expect(res.body.application.status).toBe('screening');
  });

  test('rejects an invalid status value', async () => {
    const res = await request(app)
      .patch(`/api/recruiter/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'not_a_real_status' });
    expect(res.status).toBe(400);
  });

  test('adds a note to an application', async () => {
    const res = await request(app)
      .post(`/api/recruiter/applications/${applicationId}/notes`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ content: 'Solid candidate.' });
    expect(res.status).toBe(201);
    expect(res.body.note.content).toBe('Solid candidate.');
  });

  test('rejects an empty note', async () => {
    const res = await request(app)
      .post(`/api/recruiter/applications/${applicationId}/notes`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ content: '' });
    expect(res.status).toBe(400);
  });
});

describe('Message access control', () => {
  test('the owning candidate can read their own message thread', async () => {
    const res = await request(app)
      .get(`/api/applications/${applicationId}/messages`)
      .set('Authorization', `Bearer ${candidateToken}`);
    expect(res.status).toBe(200);
  });

  test('a different candidate is forbidden from reading someone else\'s thread', async () => {
    const res = await request(app)
      .get(`/api/applications/${applicationId}/messages`)
      .set('Authorization', `Bearer ${otherCandidateToken}`);
    expect(res.status).toBe(403);
  });

  test('a recruiter can read any thread', async () => {
    const res = await request(app)
      .get(`/api/applications/${applicationId}/messages`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(res.status).toBe(200);
  });

  test('sending a message notifies the other party', async () => {
    const send = await request(app)
      .post(`/api/applications/${applicationId}/messages`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ content: 'Any update on my application?' });
    expect(send.status).toBe(201);

    const notifs = await request(app)
      .get('/api/notifications/me')
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(notifs.body.notifications.some((n) => n.message.includes('New message'))).toBe(true);
  });
});
