const { Project, Client } = require('../models');
const { validationResult } = require('express-validator');

// GET /api/projects  (public — powers the Projects & Partners showcase page)
async function listProjects(req, res) {
  try {
    const projects = await Project.findAll({
      include: [{ model: Client, as: 'client', attributes: ['id', 'companyName'] }],
      order: [['updatedAt', 'DESC']],
    });
    res.json({ projects });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/projects/me  (protected, client only — powers the client dashboard)
async function myProjects(req, res) {
  try {
    const projects = await Project.findAll({
      where: { clientId: req.user.id },
      order: [['updatedAt', 'DESC']],
    });
    res.json({ projects });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/recruiter/projects — recruiter creates a project on behalf of a client
async function createProject(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { clientId, name, description, status } = req.body;
    const client = await Client.findByPk(clientId);
    if (!client) return res.status(400).json({ error: 'Unknown clientId — the client company must exist first' });

    const project = await Project.create({
      clientId, name, description: description || null, status: status || 'planning',
    });
    const full = await Project.findByPk(project.id, {
      include: [{ model: Client, as: 'client', attributes: ['id', 'companyName'] }],
    });
    res.status(201).json({ project: full });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// PATCH /api/recruiter/projects/:id
async function updateProject(req, res) {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const { name, description, status, clientId } = req.body;
    const validStatuses = ['planning', 'in_progress', 'live', 'delivered'];
    if (status !== undefined && !validStatuses.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${validStatuses.join(', ')}` });
    }

    if (name !== undefined) project.name = name;
    if (description !== undefined) project.description = description;
    if (status !== undefined) project.status = status;
    if (clientId !== undefined) project.clientId = clientId;
    await project.save();

    const full = await Project.findByPk(project.id, {
      include: [{ model: Client, as: 'client', attributes: ['id', 'companyName'] }],
    });
    res.json({ project: full });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// DELETE /api/recruiter/projects/:id
async function deleteProject(req, res) {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    await project.destroy();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listProjects, myProjects, createProject, updateProject, deleteProject };
