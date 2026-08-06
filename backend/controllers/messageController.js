const { Application, Message, Job, Candidate, Recruiter } = require('../models');
const { validationResult } = require('express-validator');
const { notify } = require('../utils/notify');

async function checkAccess(application, req, res) {
  if (!application) {
    res.status(404).json({ error: 'Application not found' });
    return false;
  }
  if (req.user.role === 'candidate' && application.candidateId !== req.user.id) {
    res.status(403).json({ error: 'Forbidden: not your application' });
    return false;
  }
  // any recruiter can access any application's messages (jobs aren't client-specific)
  return true;
}

// GET /api/applications/:id/messages
async function listMessages(req, res) {
  try {
    const application = await Application.findByPk(req.params.id);
    if (!(await checkAccess(application, req, res))) return;

    const messages = await Message.findAll({
      where: { applicationId: application.id },
      order: [['createdAt', 'ASC']],
    });
    res.json({ messages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/applications/:id/messages
async function sendMessage(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const application = await Application.findByPk(req.params.id, {
      include: [{ model: Job, as: 'job', attributes: ['title'] }],
    });
    if (!(await checkAccess(application, req, res))) return;

    let senderName = 'Someone';
    if (req.user.role === 'candidate') {
      const candidate = await Candidate.findByPk(req.user.id);
      senderName = candidate?.fullName || application.fullName;
    } else {
      const recruiter = await Recruiter.findByPk(req.user.id);
      senderName = recruiter?.fullName || 'Mach2 Recruiter';
    }

    const message = await Message.create({
      applicationId: application.id,
      senderRole: req.user.role,
      senderId: req.user.id,
      senderName,
      content: req.body.content,
    });

    // Notify the other side
    if (req.user.role === 'candidate') {
      await notify({
        recipientRole: 'recruiter',
        recipientId: null, // broadcast — any recruiter can pick this up
        message: `New message from ${senderName} about "${application.job.title}"`,
      });
    } else if (application.candidateId) {
      await notify({
        recipientRole: 'candidate',
        recipientId: application.candidateId,
        message: `${senderName} sent you a message about your application for "${application.job.title}"`,
      });
    }

    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listMessages, sendMessage };
