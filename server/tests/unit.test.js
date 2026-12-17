import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Application } from '../src/models/Application.js';
import { User } from '../src/models/User.js';
import {
  createApplicationSchema,
  createInterviewSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from '../src/validators/application.validator.js';
import { loginSchema, registerSchema } from '../src/validators/auth.validator.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { AppError } from '../src/utils/AppError.js';

process.env.NODE_ENV = 'test';
const app = createApp();

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Trackline Unit & API Contract Suite', () => {
  describe('Zod Request Validators', () => {
    it('accepts valid registration payload and normalizes email', () => {
      const parsed = registerSchema.safeParse({
        name: '  Alex Rivera ',
        email: '  Alex@Example.COM ',
        password: 'StrongPassword123!',
        weeklyGoal: '7',
      });
      assert.equal(parsed.success, true);
      assert.equal(parsed.data.name, 'Alex Rivera');
      assert.equal(parsed.data.email, 'alex@example.com');
      assert.equal(parsed.data.weeklyGoal, 7);
    });

    it('rejects short password and invalid email on registration', () => {
      const badPass = registerSchema.safeParse({
        name: 'Alex',
        email: 'alex@example.com',
        password: 'short',
      });
      assert.equal(badPass.success, false);

      const badEmail = loginSchema.safeParse({
        email: 'not-an-email',
        password: 'Password123!',
      });
      assert.equal(badEmail.success, false);
    });

    it('enforces salaryMax >= salaryMin and http/https job URLs', () => {
      const badSalary = createApplicationSchema.safeParse({
        company: 'Stripe',
        role: 'Engineer',
        salaryMin: 180000,
        salaryMax: 150000,
      });
      assert.equal(badSalary.success, false);

      const badUrl = createApplicationSchema.safeParse({
        company: 'Stripe',
        role: 'Engineer',
        jobUrl: 'javascript:alert(1)',
      });
      assert.equal(badUrl.success, false);

      const valid = createApplicationSchema.safeParse({
        company: 'Stripe',
        role: 'Backend Engineer',
        salaryMin: '140000',
        salaryMax: '180000',
        jobUrl: 'https://stripe.com/jobs',
        followUpDate: '',
        contactEmail: '',
        tags: ['Node.js', 'MongoDB'],
      });
      assert.equal(valid.success, true);
      assert.equal(valid.data.salaryMin, 140000);
      assert.equal(valid.data.followUpDate, null);
    });

    it('validates partial updates, interview rounds, and list query defaults', () => {
      const updateOk = updateApplicationSchema.safeParse({ status: 'offer' });
      assert.equal(updateOk.success, true);

      const roundOk = createInterviewSchema.safeParse({
        title: 'System Design',
        format: 'video',
        outcome: 'scheduled',
      });
      assert.equal(roundOk.success, true);

      const queryDefaults = listApplicationsQuerySchema.safeParse({});
      assert.equal(queryDefaults.success, true);
      assert.equal(queryDefaults.data.page, 1);
      assert.equal(queryDefaults.data.limit, 50);
      assert.equal(queryDefaults.data.sort, 'updatedAt');
    });
  });

  describe('Mongoose Schema Validation', () => {
    it('validates User schema constraints synchronously', () => {
      const validUser = new User({
        name: 'Jordan Lee',
        email: 'jordan@example.com',
        password: 'Password123!',
      });
      assert.equal(validUser.validateSync(), undefined);

      const invalidUser = new User({
        name: 'J',
        email: 'bad-email',
        password: '123',
      });
      const err = invalidUser.validateSync();
      assert.ok(err);
      assert.ok(err.errors.name);
      assert.ok(err.errors.email);
      assert.ok(err.errors.password);
    });

    it('validates Application schema, subdocuments, and salary range', () => {
      const userId = new mongoose.Types.ObjectId();
      const validApp = new Application({
        user: userId,
        company: 'Linear',
        role: 'Full-Stack Engineer',
        status: 'interview',
        salaryMin: 150000,
        salaryMax: 185000,
        tags: ['React', 'Express', 'MongoDB'],
        interviews: [{ title: 'Pairing Session', format: 'video', outcome: 'scheduled' }],
      });
      assert.equal(validApp.validateSync(), undefined);

      const badApp = new Application({
        user: userId,
        company: 'Linear',
        role: 'Full-Stack Engineer',
        salaryMin: 200000,
        salaryMax: 120000,
        tags: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
      });
      const err = badApp.validateSync();
      assert.ok(err);
      assert.ok(err.errors.salaryMax);
      assert.ok(err.errors.tags);
    });
  });

  describe('Centralized Error Handler Middleware', () => {
    it('maps Mongoose CastError, duplicate key 11000, JWT error, and AppError cleanly', () => {
      const castRes = createMockRes();
      errorHandler(new mongoose.Error.CastError('ObjectId', 'bad-id', '_id'), {}, castRes, () => {});
      assert.equal(castRes.statusCode, 400);
      assert.equal(castRes.body.success, false);

      const dupRes = createMockRes();
      errorHandler({ code: 11000, keyPattern: { email: 1 } }, {}, dupRes, () => {});
      assert.equal(dupRes.statusCode, 409);
      assert.match(dupRes.body.message, /email/i);

      const jwtRes = createMockRes();
      errorHandler({ name: 'TokenExpiredError', message: 'jwt expired' }, {}, jwtRes, () => {});
      assert.equal(jwtRes.statusCode, 401);

      const opRes = createMockRes();
      errorHandler(new AppError('Custom conflict', 409), {}, opRes, () => {});
      assert.equal(opRes.statusCode, 409);
      assert.equal(opRes.body.message, 'Custom conflict');
    });
  });

  describe('Express App HTTP Contract & Security', () => {
    it('sets security headers via Helmet and returns structured 404 on unknown routes', async () => {
      const res = await request(app).get('/api/does-not-exist');
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
      assert.ok(res.headers['x-content-type-options']);
    });

    it('reports database status from GET /api/health', async () => {
      const res = await request(app).get('/api/health');
      assert.equal(res.status, 503);
      assert.equal(res.body.service, 'trackline-api');
      assert.equal(res.body.database, 'disconnected');
    });

    it('rejects malformed registration payloads before touching the database', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'invalid',
        password: '123',
      });
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.ok(Array.isArray(res.body.details));
    });

    it('protects all /api/applications routes when JWT bearer header is missing or invalid', async () => {
      const noHeader = await request(app).get('/api/applications');
      assert.equal(noHeader.status, 401);

      const badToken = await request(app)
        .get('/api/applications/analytics')
        .set('Authorization', 'Bearer not.a.real.jwt');
      assert.equal(badToken.status, 401);
    });
  });
});
