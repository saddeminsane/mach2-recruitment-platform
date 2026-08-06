const { Job, Skill } = require('../models');

// GET /api/jobs?skill=SQL
async function listJobs(req, res) {
  try {
    const { skill } = req.query;

    const include = [{
      model: Skill,
      as: 'skills',
      attributes: ['id', 'name'],
      through: { attributes: [] },
      ...(skill ? { where: { name: { [require('sequelize').Op.like]: `%${skill}%` } } } : {}),
    }];

    const jobs = await Job.findAll({
      where: { isActive: true },
      include,
      order: [['createdAt', 'DESC']],
    });

    res.json({ jobs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/jobs/:id
async function getJob(req, res) {
  try {
    const job = await Job.findByPk(req.params.id, {
      include: [{ model: Skill, as: 'skills', attributes: ['id', 'name'], through: { attributes: [] } }],
    });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ job });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listJobs, getJob };
