const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  listJobsWithCounts, getJobApplicants, getApplicationDetail,
  updateApplicationStatus, addNote, scheduleInterview, updateInterview,
  createJob, updateJob, deleteJob, listClients,
  listTeam, createTeamMember, deleteTeamMember,
} = require('../controllers/recruiterController');
const { createPartner, updatePartner, deletePartner } = require('../controllers/partnerController');
const { createProject, updateProject, deleteProject } = require('../controllers/projectController');
const { getSummary, exportCSV } = require('../controllers/reportController');

router.use(requireAuth, requireRole('recruiter'));

router.get('/jobs', listJobsWithCounts);
router.post(
  '/jobs',
  [
    body('title').notEmpty().withMessage('Title is required'),
    body('location').notEmpty().withMessage('Location is required'),
    body('description').notEmpty().withMessage('Description is required'),
  ],
  createJob
);
router.patch('/jobs/:id', updateJob);
router.delete('/jobs/:id', deleteJob);
router.get('/jobs/:jobId/applicants', getJobApplicants);

router.get('/applications/:id', getApplicationDetail);
router.patch('/applications/:id/status', updateApplicationStatus);
router.post('/applications/:id/notes', [body('content').notEmpty().withMessage('Note content is required')], addNote);

router.post(
  '/applications/:id/interviews',
  [
    body('type').notEmpty().withMessage('Interview type is required'),
    body('scheduledAt').isISO8601().withMessage('scheduledAt must be a valid date/time'),
  ],
  scheduleInterview
);
router.patch('/interviews/:id', updateInterview);

router.post('/partners', [body('name').notEmpty().withMessage('Partner name is required')], createPartner);
router.patch('/partners/:id', updatePartner);
router.delete('/partners/:id', deletePartner);

router.get('/clients', listClients);
router.post(
  '/projects',
  [
    body('clientId').isInt().withMessage('clientId is required'),
    body('name').notEmpty().withMessage('Project name is required'),
  ],
  createProject
);
router.patch('/projects/:id', updateProject);
router.delete('/projects/:id', deleteProject);

router.get('/reports/summary', getSummary);
router.get('/reports/export', exportCSV);

router.get('/team', listTeam);
router.post(
  '/team',
  [
    body('fullName').notEmpty().withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('isAdmin').optional().isBoolean().withMessage('isAdmin must be true or false'),
  ],
  createTeamMember
);
router.delete('/team/:id', deleteTeamMember);

module.exports = router;
