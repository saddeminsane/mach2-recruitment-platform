const { Partner } = require('../models');
const { validationResult } = require('express-validator');

// GET /api/partners
async function listPartners(req, res) {
  try {
    const partners = await Partner.findAll({ order: [['name', 'ASC']] });
    res.json({ partners });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/recruiter/partners — recruiter-only, mounted under recruiterRoutes
async function createPartner(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { name, website } = req.body;
    const partner = await Partner.create({ name, website: website || null });
    res.status(201).json({ partner });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// DELETE /api/recruiter/partners/:id — recruiter-only
async function deletePartner(req, res) {
  try {
    const partner = await Partner.findByPk(req.params.id);
    if (!partner) return res.status(404).json({ error: 'Partner not found' });
    await partner.destroy();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// PATCH /api/recruiter/partners/:id
async function updatePartner(req, res) {
  try {
    const partner = await Partner.findByPk(req.params.id);
    if (!partner) return res.status(404).json({ error: 'Partner not found' });

    const { name, website } = req.body;
    if (name !== undefined) partner.name = name;
    if (website !== undefined) partner.website = website;
    await partner.save();

    res.json({ partner });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listPartners, createPartner, updatePartner, deletePartner };
