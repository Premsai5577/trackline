import { Router } from 'express';
import {
  addInterviewRound,
  createApplication,
  deleteApplication,
  deleteInterviewRound,
  exportApplicationsCsv,
  getAnalytics,
  getApplicationById,
  listApplications,
  updateApplication,
  updateApplicationStatus,
  updateInterviewRound,
} from '../controllers/application.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createApplicationSchema,
  createInterviewSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
  updateInterviewSchema,
  updateStatusSchema,
} from '../validators/application.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listApplicationsQuerySchema, 'query'), listApplications);
router.get('/analytics', getAnalytics);
router.get('/export/csv', validate(listApplicationsQuerySchema, 'query'), exportApplicationsCsv);

router.post('/', validate(createApplicationSchema), createApplication);
router.get('/:id', getApplicationById);
router.put('/:id', validate(updateApplicationSchema), updateApplication);
router.patch('/:id', validate(updateApplicationSchema), updateApplication);
router.patch('/:id/status', validate(updateStatusSchema), updateApplicationStatus);
router.delete('/:id', deleteApplication);

router.post('/:id/interviews', validate(createInterviewSchema), addInterviewRound);
router.patch('/:id/interviews/:roundId', validate(updateInterviewSchema), updateInterviewRound);
router.delete('/:id/interviews/:roundId', deleteInterviewRound);

export default router;
