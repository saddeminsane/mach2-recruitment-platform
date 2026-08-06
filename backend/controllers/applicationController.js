const { Application, Job, Skill, Candidate, Interview, Recruiter } = require('../models');
const { validationResult } = require('express-validator');

// POST /api/applications  (multipart/form-data, field "cv" for the file)
// Works for logged-in candidates AND guests (candidateId is optional)
async function createApplication(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { jobId, fullName, email, phone, message } = req.body;

    const job = await Job.findByPk(jobId);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    // skills may arrive as a JSON string, a comma-separated string, or repeated fields
    let skillNames = [];
    if (req.body.skills) {
      try {
        const parsed = JSON.parse(req.body.skills);
        skillNames = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        skillNames = req.body.skills.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }

    // If the request has a valid JWT for a candidate, link the application to their account
    const candidateId = req.user && req.user.role === 'candidate' ? req.user.id : null;

    const application = await Application.create({
      jobId,
      candidateId,
      fullName,
      email,
      phone: phone || null,
      message: message || null,
      cvPath: req.file ? `/uploads/${req.file.filename}` : null,
      status: 'applied',
    });

    if (skillNames.length) {
      const skills = await Skill.findAll({ where: { name: skillNames } });
      await application.setSkills(skills);
    }

    const full = await Application.findByPk(application.id, {
      include: [
        { model: Job, as: 'job', attributes: ['id', 'title'] },
        { model: Skill, as: 'skills', attributes: ['id', 'name'], through: { attributes: [] } },
      ],
    });

    res.status(201).json({ application: full });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/applications/me  (protected, candidate only)
async function myApplications(req, res) {
  try {
    const applications = await Application.findAll({
      where: { candidateId: req.user.id },
      include: [
        { model: Job, as: 'job', attributes: ['id', 'title', 'type', 'location'] },
        { model: Skill, as: 'skills', attributes: ['id', 'name'], through: { attributes: [] } },
        {
          model: Interview, as: 'interviews',
          where: { status: 'scheduled' },
          required: false,
          include: [{ model: Recruiter, as: 'recruiter', attributes: ['fullName'] }],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ applications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { createApplication, myApplications };
