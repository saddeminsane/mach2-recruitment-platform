process.env.NODE_ENV = 'test';
const request = require('supertest');
const app = require('../server');
const { sequelize, Job, Skill } = require('../models');

let job1, job2, skillJs, skillSql;

beforeAll(async () => {
  await sequelize.sync({ force: true });

  skillJs = await Skill.create({ name: 'JavaScript' });
  skillSql = await Skill.create({ name: 'SQL' });

  job1 = await Job.create({
    title: 'Backend Developer', type: 'Full-time', location: 'Sousse', description: 'Build APIs.', isActive: true,
  });
  await job1.setSkills([skillJs, skillSql]);

  job2 = await Job.create({
    title: 'Frontend Developer', type: 'Full-time', location: 'Sousse', description: 'Build UIs.', isActive: true,
  });
  await job2.setSkills([skillJs]);

  await Job.create({
    title: 'Archived Role', type: 'Full-time', location: 'Sousse', description: 'Should not appear.', isActive: false,
  });
});

afterAll(async () => {
  await sequelize.close();
});

describe('GET /api/jobs', () => {
  test('returns only active jobs', async () => {
    const res = await request(app).get('/api/jobs');
    expect(res.status).toBe(200);
    expect(res.body.jobs.length).toBe(2);
    expect(res.body.jobs.some((j) => j.title === 'Archived Role')).toBe(false);
  });

  test('includes skills for each job', async () => {
    const res = await request(app).get('/api/jobs');
    const backend = res.body.jobs.find((j) => j.title === 'Backend Developer');
    expect(backend.skills.map((s) => s.name).sort()).toEqual(['JavaScript', 'SQL']);
  });

  test('filters by skill', async () => {
    const res = await request(app).get('/api/jobs?skill=SQL');
    expect(res.status).toBe(200);
    expect(res.body.jobs.length).toBe(1);
    expect(res.body.jobs[0].title).toBe('Backend Developer');
  });

  test('returns an empty array for a skill that matches nothing', async () => {
    const res = await request(app).get('/api/jobs?skill=Cobol');
    expect(res.status).toBe(200);
    expect(res.body.jobs.length).toBe(0);
  });
});

describe('GET /api/jobs/:id', () => {
  test('returns a single job with its skills', async () => {
    const res = await request(app).get(`/api/jobs/${job1.id}`);
    expect(res.status).toBe(200);
    expect(res.body.job.title).toBe('Backend Developer');
  });

  test('returns 404 for a non-existent job', async () => {
    const res = await request(app).get('/api/jobs/999999');
    expect(res.status).toBe(404);
  });
});
