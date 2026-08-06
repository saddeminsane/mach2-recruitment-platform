const { Job, Application, Skill, Candidate, Note, Recruiter, Interview, Client } = require('../models');
const { validationResult } = require('express-validator');
const { notify } = require('../utils/notify');
const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;

const VALID_STATUSES = [
  'applied', 'screening', 'interview', 'technical_interview',
  'hr_interview', 'offer', 'accepted', 'rejected', 'withdrawn',
];
const VALID_INTERVIEW_TYPES = ['screening', 'interview', 'technical_interview', 'hr_interview'];

// GET /api/recruiter/jobs — every job with an applicant count
async function listJobsWithCounts(req, res) {
  try {
    const jobs = await Job.findAll({
      include: [{ model: Skill, as: 'skills', attributes: ['id', 'name'], through: { attributes: [] } }],
      order: [['createdAt', 'DESC']],
    });

    const jobsWithCounts = await Promise.all(jobs.map(async (job) => {
      const total = await Application.count({ where: { jobId: job.id } });
      return { ...job.toJSON(), applicantCount: total };
    }));

    res.json({ jobs: jobsWithCounts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/recruiter/jobs/:jobId/applicants — pipeline + applicant table for one job
async function getJobApplicants(req, res) {
  try {
    const job = await Job.findByPk(req.params.jobId, {
      include: [{ model: Skill, as: 'skills', attributes: ['id', 'name'], through: { attributes: [] } }],
    });
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const applications = await Application.findAll({
      where: { jobId: job.id },
      include: [
        { model: Candidate, as: 'candidate', attributes: ['id', 'fullName', 'email', 'phone'] },
        { model: Skill, as: 'skills', attributes: ['id', 'name'], through: { attributes: [] } },
      ],
      order: [['createdAt', 'DESC']],
    });

    const pipeline = {};
    VALID_STATUSES.forEach((s) => { pipeline[s] = 0; });
    applications.forEach((a) => { pipeline[a.status] = (pipeline[a.status] || 0) + 1; });

    res.json({ job, pipeline, applications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/recruiter/applications/:id — full applicant detail with notes
async function getApplicationDetail(req, res) {
  try {
    const application = await Application.findByPk(req.params.id, {
      include: [
        { model: Job, as: 'job', attributes: ['id', 'title', 'type', 'location'] },
        { model: Candidate, as: 'candidate', attributes: ['id', 'fullName', 'email', 'phone'] },
        { model: Skill, as: 'skills', attributes: ['id', 'name'], through: { attributes: [] } },
        {
          model: Note, as: 'notes',
          include: [{ model: Recruiter, as: 'recruiter', attributes: ['id', 'fullName'] }],
        },
        {
          model: Interview, as: 'interviews',
          include: [{ model: Recruiter, as: 'recruiter', attributes: ['id', 'fullName'] }],
        },
      ],
      order: [
        [{ model: Note, as: 'notes' }, 'createdAt', 'DESC'],
        [{ model: Interview, as: 'interviews' }, 'scheduledAt', 'ASC'],
      ],
    });
    if (!application) return res.status(404).json({ error: 'Application not found' });
    res.json({ application });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// PATCH /api/recruiter/applications/:id/status
async function updateApplicationStatus(req, res) {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(', ')}` });
  }

  try {
    const application = await Application.findByPk(req.params.id, {
      include: [{ model: Job, as: 'job', attributes: ['title'] }],
    });
    if (!application) return res.status(404).json({ error: 'Application not found' });

    application.status = status;
    await application.save();

    if (application.candidateId) {
      await notify({
        recipientRole: 'candidate',
        recipientId: application.candidateId,
        message: `Your application for "${application.job.title}" moved to: ${status.replace(/_/g, ' ')}`,
      });
    }

    res.json({ application });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/recruiter/applications/:id/notes
async function addNote(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const application = await Application.findByPk(req.params.id);
    if (!application) return res.status(404).json({ error: 'Application not found' });

    const note = await Note.create({
      applicationId: application.id,
      recruiterId: req.user.id,
      content: req.body.content,
    });

    const full = await Note.findByPk(note.id, {
      include: [{ model: Recruiter, as: 'recruiter', attributes: ['id', 'fullName'] }],
    });

    res.status(201).json({ note: full });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/recruiter/applications/:id/interviews — schedule a new interview
async function scheduleInterview(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { type, scheduledAt, meetingLink } = req.body;
  if (!VALID_INTERVIEW_TYPES.includes(type)) {
    return res.status(400).json({ error: `type must be one of: ${VALID_INTERVIEW_TYPES.join(', ')}` });
  }

  try {
    const application = await Application.findByPk(req.params.id, {
      include: [{ model: Job, as: 'job', attributes: ['title'] }],
    });
    if (!application) return res.status(404).json({ error: 'Application not found' });

    const interview = await Interview.create({
      applicationId: application.id,
      recruiterId: req.user.id,
      type,
      scheduledAt,
      meetingLink: meetingLink || null,
      status: 'scheduled',
    });

    // Scheduling an interview also naturally advances the application's pipeline stage
    application.status = type;
    await application.save();

    if (application.candidateId) {
      const when = new Date(scheduledAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
      await notify({
        recipientRole: 'candidate',
        recipientId: application.candidateId,
        message: `Interview scheduled for "${application.job.title}" on ${when}`,
      });
    }

    const full = await Interview.findByPk(interview.id, {
      include: [{ model: Recruiter, as: 'recruiter', attributes: ['id', 'fullName'] }],
    });

    res.status(201).json({ interview: full, application });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// PATCH /api/recruiter/interviews/:id — reschedule, cancel, mark complete, or add feedback
async function updateInterview(req, res) {
  try {
    const interview = await Interview.findByPk(req.params.id);
    if (!interview) return res.status(404).json({ error: 'Interview not found' });

    const { scheduledAt, meetingLink, status, feedback } = req.body;
    if (status && !['scheduled', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'status must be scheduled, completed, or cancelled' });
    }
    if (scheduledAt !== undefined && isNaN(new Date(scheduledAt).getTime())) {
      return res.status(400).json({ error: 'scheduledAt must be a valid date/time' });
    }

    if (scheduledAt !== undefined) interview.scheduledAt = scheduledAt;
    if (meetingLink !== undefined) interview.meetingLink = meetingLink;
    if (status !== undefined) interview.status = status;
    if (feedback !== undefined) interview.feedback = feedback;
    await interview.save();

    res.json({ interview });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/recruiter/jobs — create a new job posting
async function createJob(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { title, type, location, description } = req.body;
    const job = await Job.create({ title, type, location, description, isActive: true });

    let skillNames = [];
    if (req.body.skills) {
      skillNames = Array.isArray(req.body.skills) ? req.body.skills : String(req.body.skills).split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (skillNames.length) {
      const skills = await Skill.findAll({ where: { name: skillNames } });
      await job.setSkills(skills);
    }

    const full = await Job.findByPk(job.id, {
      include: [{ model: Skill, as: 'skills', attributes: ['id', 'name'], through: { attributes: [] } }],
    });
    res.status(201).json({ job: full });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// PATCH /api/recruiter/jobs/:id — edit a job, or toggle isActive to archive/reopen it
async function updateJob(req, res) {
  try {
    const job = await Job.findByPk(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const { title, type, location, description, isActive, skills } = req.body;
    if (title !== undefined) job.title = title;
    if (type !== undefined) job.type = type;
    if (location !== undefined) job.location = location;
    if (description !== undefined) job.description = description;
    if (isActive !== undefined) job.isActive = isActive;
    await job.save();

    if (skills !== undefined) {
      const skillNames = Array.isArray(skills) ? skills : String(skills).split(',').map((s) => s.trim()).filter(Boolean);
      const skillRows = await Skill.findAll({ where: { name: skillNames } });
      await job.setSkills(skillRows);
    }

    const full = await Job.findByPk(job.id, {
      include: [{ model: Skill, as: 'skills', attributes: ['id', 'name'], through: { attributes: [] } }],
    });
    res.json({ job: full });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// DELETE /api/recruiter/jobs/:id — permanently removes the job (and its applications, via cascade)
async function deleteJob(req, res) {
  try {
    const job = await Job.findByPk(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    await job.destroy();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/recruiter/clients — used to populate a client picker when creating a project
async function listClients(req, res) {
  try {
    const clients = await Client.findAll({ attributes: ['id', 'companyName'], order: [['companyName', 'ASC']] });
    res.json({ clients });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/recruiter/team — every HR account at the same company (colleagues)
async function listTeam(req, res) {
  try {
    const me = await Recruiter.findByPk(req.user.id);
    if (!me) return res.status(404).json({ error: 'Recruiter not found' });

    const team = await Recruiter.findAll({
      where: { clientId: me.clientId },
      attributes: ['id', 'fullName', 'email', 'title', 'isAdmin', 'createdAt'],
      order: [['fullName', 'ASC']],
    });
    res.json({ team, meId: me.id, meIsAdmin: me.isAdmin });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/recruiter/team — an existing admin HR account creates another one for its own
// company, with no need to know/pass a clientId — it's inherited from the logged-in recruiter.
async function createTeamMember(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const me = await Recruiter.findByPk(req.user.id);
    if (!me) return res.status(404).json({ error: 'Recruiter not found' });
    if (!me.isAdmin) return res.status(403).json({ error: 'Only an HR admin can create new HR accounts.' });

    const { fullName, email, password, title, isAdmin } = req.body;

    const existing = await Recruiter.findOne({ where: { email } });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const recruiter = await Recruiter.create({
      clientId: me.clientId, fullName, email, passwordHash, title: title || null, isAdmin: !!isAdmin,
    });

    res.status(201).json({
      recruiter: {
        id: recruiter.id, fullName: recruiter.fullName, email: recruiter.email,
        title: recruiter.title, isAdmin: recruiter.isAdmin,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// DELETE /api/recruiter/team/:id — remove a colleague's HR access (can't remove yourself,
// and can't remove the last remaining admin — someone has to be able to manage the team)
async function deleteTeamMember(req, res) {
  try {
    if (String(req.params.id) === String(req.user.id)) {
      return res.status(400).json({ error: "You can't remove your own account." });
    }

    const me = await Recruiter.findByPk(req.user.id);
    if (!me) return res.status(404).json({ error: 'Recruiter not found' });
    if (!me.isAdmin) return res.status(403).json({ error: 'Only an HR admin can remove HR accounts.' });

    const target = await Recruiter.findByPk(req.params.id);
    if (!target || target.clientId !== me.clientId) {
      return res.status(404).json({ error: 'Recruiter not found' });
    }

    if (target.isAdmin) {
      const adminCount = await Recruiter.count({ where: { clientId: me.clientId, isAdmin: true } });
      if (adminCount <= 1) {
        return res.status(400).json({ error: "Can't remove the last admin — promote someone else first." });
      }
    }

    await target.destroy();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  listJobsWithCounts, getJobApplicants, getApplicationDetail,
  updateApplicationStatus, addNote, scheduleInterview, updateInterview,
  createJob, updateJob, deleteJob, listClients, VALID_STATUSES,
  listTeam, createTeamMember, deleteTeamMember,
};
