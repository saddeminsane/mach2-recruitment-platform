const { Application, Job, sequelize } = require('../models');
const { QueryTypes } = require('sequelize');

const VALID_STATUSES = [
  'applied', 'screening', 'interview', 'technical_interview',
  'hr_interview', 'offer', 'accepted', 'rejected', 'withdrawn',
];

// GET /api/recruiter/reports/summary
async function getSummary(req, res) {
  try {
    // Hiring funnel — count of applications currently at each stage
    const funnelRows = await Application.findAll({
      attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['status'],
      raw: true,
    });
    const funnel = {};
    VALID_STATUSES.forEach((s) => { funnel[s] = 0; });
    funnelRows.forEach((r) => { funnel[r.status] = parseInt(r.count, 10); });

    // Applications per month, last 6 months
    const monthlyRows = await sequelize.query(
      `SELECT DATE_FORMAT(createdAt, '%Y-%m') AS month, COUNT(*) AS count
       FROM applications
       WHERE createdAt >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY month
       ORDER BY month ASC;`,
      { type: QueryTypes.SELECT }
    );

    // Average time-to-hire (days between application createdAt and the moment it was marked accepted)
    const timeToHireRows = await sequelize.query(
      `SELECT AVG(DATEDIFF(updatedAt, createdAt)) AS avgDays, COUNT(*) AS hiredCount
       FROM applications
       WHERE status = 'accepted';`,
      { type: QueryTypes.SELECT }
    );
    const avgTimeToHireDays = timeToHireRows[0].avgDays ? Math.round(timeToHireRows[0].avgDays) : null;
    const hiredCount = parseInt(timeToHireRows[0].hiredCount, 10) || 0;

    // Top jobs by number of applications
    const topJobsRows = await sequelize.query(
      `SELECT j.title, COUNT(a.id) AS count
       FROM jobs j
       LEFT JOIN applications a ON a.jobId = j.id
       GROUP BY j.id, j.title
       ORDER BY count DESC
       LIMIT 5;`,
      { type: QueryTypes.SELECT }
    );

    const totalApplications = Object.values(funnel).reduce((sum, n) => sum + n, 0);

    res.json({
      totalApplications,
      funnel,
      applicationsPerMonth: monthlyRows,
      avgTimeToHireDays,
      hiredCount,
      topJobs: topJobsRows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/recruiter/reports/export — CSV of all applications (optional ?jobId= filter)
async function exportCSV(req, res) {
  try {
    const where = {};
    if (req.query.jobId) where.jobId = req.query.jobId;

    const applications = await Application.findAll({
      where,
      include: [{ model: Job, as: 'job', attributes: ['title'] }],
      order: [['createdAt', 'DESC']],
    });

    const escape = (val) => {
      const str = String(val ?? '');
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const header = ['Candidate Name', 'Email', 'Phone', 'Job Title', 'Status', 'Applied Date'];
    const rows = applications.map((a) => [
      a.fullName,
      a.email,
      a.phone || '',
      a.job?.title || '',
      a.status,
      new Date(a.createdAt).toISOString().slice(0, 10),
    ]);

    const csv = [header, ...rows].map((row) => row.map(escape).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="applications.csv"');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getSummary, exportCSV };
