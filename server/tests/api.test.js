import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { createApp } from '../src/app.js';

let app;
let authToken;
let secondUserToken;
let createdAppId;
let createdRoundId;

describe('Trackline API Integration Suite', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    const externalUri = process.env.TEST_MONGODB_URI;
    if (externalUri) {
      process.env.MONGODB_URI = externalUri;
      await connectDatabase({ forceMemory: false });
    } else {
      await connectDatabase({ forceMemory: true });
    }
    app = createApp();
  });

  after(async () => {
    await disconnectDatabase();
  });

  it('returns healthy status from GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  describe('Authentication', () => {
    it('registers a new user and returns JWT token', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Jordan Lee',
        email: 'jordan@example.com',
        password: 'Password123!',
        targetRole: 'MERN Developer',
        weeklyGoal: 8,
      });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.token);
      assert.equal(res.body.data.user.email, 'jordan@example.com');
      assert.equal(res.body.data.user.password, undefined);
      authToken = res.body.data.token;
    });

    it('rejects duplicate email registration with 409', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Jordan Duplicate',
        email: 'jordan@example.com',
        password: 'Password123!',
      });

      assert.equal(res.status, 409);
      assert.equal(res.body.success, false);
    });

    it('rejects invalid login credentials with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'jordan@example.com',
        password: 'WrongPassword!',
      });

      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
    });

    it('authenticates valid user and returns profile on GET /api/auth/me', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'jordan@example.com',
        password: 'Password123!',
      });
      assert.equal(loginRes.status, 200);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.data.token}`);
      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.data.user.weeklyGoal, 8);
    });

    it('supports instant demo workspace sign-in with seeded records', async () => {
      const demoRes = await request(app).post('/api/auth/demo');
      assert.equal(demoRes.status, 200);
      assert.equal(demoRes.body.data.user.email, 'demo@trackline.app');

      const listRes = await request(app)
        .get('/api/applications')
        .set('Authorization', `Bearer ${demoRes.body.data.token}`);
      assert.equal(listRes.status, 200);
      assert.ok(listRes.body.data.items.length >= 8);
    });
  });

  describe('Applications CRUD, Validation & Authorization', () => {
    it('blocks unauthenticated access with 401', async () => {
      const res = await request(app).get('/api/applications');
      assert.equal(res.status, 401);
    });

    it('validates salary range and URL format on create', async () => {
      const badSalary = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          company: 'Acme Corp',
          role: 'Engineer',
          salaryMin: 150000,
          salaryMax: 120000,
        });
      assert.equal(badSalary.status, 400);

      const badUrl = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          company: 'Acme Corp',
          role: 'Engineer',
          jobUrl: 'javascript:alert(1)',
        });
      assert.equal(badUrl.status, 400);
    });

    it('creates an application with initial activity log', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const res = await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          company: 'Linear Labs',
          role: 'Full-Stack Engineer',
          status: 'applied',
          priority: 'high',
          workMode: 'remote',
          location: 'Remote',
          salaryMin: 140000,
          salaryMax: 170000,
          currency: 'USD',
          jobUrl: 'https://linear.app/careers',
          tags: ['React', 'Node.js'],
          followUpDate: tomorrow.toISOString(),
          notes: 'Submitted tailored resume.',
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.data.application.company, 'Linear Labs');
      assert.equal(res.body.data.application.activityLog.length, 1);
      createdAppId = res.body.data.application.id;
    });

    it('updates status via PATCH /status and appends transition to activity log', async () => {
      const res = await request(app)
        .patch(`/api/applications/${createdAppId}/status`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: 'interview' });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.application.status, 'interview');
      assert.match(
        res.body.data.application.activityLog[0].detail,
        /Moved from applied to interview/
      );
    });

    it('enforces per-user data isolation', async () => {
      const otherReg = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'second@example.com',
        password: 'Password123!',
      });
      secondUserToken = otherReg.body.data.token;

      const forbiddenGet = await request(app)
        .get(`/api/applications/${createdAppId}`)
        .set('Authorization', `Bearer ${secondUserToken}`);
      assert.equal(forbiddenGet.status, 404);
    });

    it('returns 400 for malformed MongoDB ObjectId', async () => {
      const res = await request(app)
        .get('/api/applications/not-a-valid-id')
        .set('Authorization', `Bearer ${authToken}`);
      assert.equal(res.status, 400);
    });
  });

  describe('Interview Rounds, Analytics & CSV Export', () => {
    it('adds, updates, and deletes interview rounds', async () => {
      const addRes = await request(app)
        .post(`/api/applications/${createdAppId}/interviews`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Technical Pairing Round',
          interviewer: 'Alex Chen',
          format: 'video',
          outcome: 'scheduled',
          notes: 'Focus on REST API design',
        });

      assert.equal(addRes.status, 201);
      assert.equal(addRes.body.data.application.interviews.length, 1);
      createdRoundId = addRes.body.data.application.interviews[0].id;

      const updateRes = await request(app)
        .patch(`/api/applications/${createdAppId}/interviews/${createdRoundId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ outcome: 'passed' });

      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.body.data.application.interviews[0].outcome, 'passed');

      const delRes = await request(app)
        .delete(`/api/applications/${createdAppId}/interviews/${createdRoundId}`)
        .set('Authorization', `Bearer ${authToken}`);

      assert.equal(delRes.status, 200);
      assert.equal(delRes.body.data.application.interviews.length, 0);
    });

    it('computes accurate pipeline analytics via MongoDB aggregation', async () => {
      const res = await request(app)
        .get('/api/applications/analytics')
        .set('Authorization', `Bearer ${authToken}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.summary.total, 1);
      assert.equal(res.body.data.summary.interviews, 1);
      assert.equal(res.body.data.summary.responseRate, 100);
      assert.equal(res.body.data.followUpRadar.length, 1);
    });

    it('exports filtered CSV with formula injection protection', async () => {
      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          company: '=CMD()',
          role: 'Security QA',
          status: 'wishlist',
        });

      const res = await request(app)
        .get('/api/applications/export/csv')
        .set('Authorization', `Bearer ${authToken}`);

      assert.equal(res.status, 200);
      assert.match(res.headers['content-type'], /text\/csv/);
      assert.ok(res.text.includes('Company,Role,Status'));
      assert.ok(res.text.includes('"\'=CMD()"'));
    });

    it('deletes an application cleanly', async () => {
      const res = await request(app)
        .delete(`/api/applications/${createdAppId}`)
        .set('Authorization', `Bearer ${authToken}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.id, createdAppId);
    });
  });
});
