const bcrypt = require('bcrypt');
const { validationResult } = require('express-validator');
const { signToken } = require('../utils/token');
const { Candidate, Client, Recruiter } = require('../models');

const SALT_ROUNDS = 10;

function handleValidation(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return false;
  }
  return true;
}

// ---------- Candidate ----------
async function registerCandidate(req, res) {
  if (!handleValidation(req, res)) return;
  const { fullName, email, password, phone } = req.body;

  try {
    const existing = await Candidate.findOne({ where: { email } });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const candidate = await Candidate.create({ fullName, email, passwordHash, phone });

    const token = signToken({ id: candidate.id, role: 'candidate' });
    res.status(201).json({
      token,
      user: { id: candidate.id, fullName: candidate.fullName, email: candidate.email, role: 'candidate' },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function loginCandidate(req, res) {
  if (!handleValidation(req, res)) return;
  const { email, password } = req.body;

  try {
    const candidate = await Candidate.findOne({ where: { email } });
    if (!candidate) return res.status(401).json({ error: 'Invalid email or password' });

    const match = await bcrypt.compare(password, candidate.passwordHash);
    if (!match) return res.status(401).json({ error: 'Invalid email or password' });

    const token = signToken({ id: candidate.id, role: 'candidate' });
    res.json({
      token,
      user: { id: candidate.id, fullName: candidate.fullName, email: candidate.email, role: 'candidate' },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// ---------- Client ----------
async function registerClient(req, res) {
  if (!handleValidation(req, res)) return;
  const { companyName, contactName, email, password } = req.body;

  try {
    const existing = await Client.findOne({ where: { email } });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const client = await Client.create({ companyName, contactName, email, passwordHash });

    const token = signToken({ id: client.id, role: 'client' });
    res.status(201).json({
      token,
      user: { id: client.id, companyName: client.companyName, email: client.email, role: 'client' },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function loginClient(req, res) {
  if (!handleValidation(req, res)) return;
  const { email, password } = req.body;

  try {
    const client = await Client.findOne({ where: { email } });
    if (!client) return res.status(401).json({ error: 'Invalid email or password' });

    const match = await bcrypt.compare(password, client.passwordHash);
    if (!match) return res.status(401).json({ error: 'Invalid email or password' });

    const token = signToken({ id: client.id, role: 'client' });
    res.json({
      token,
      user: { id: client.id, companyName: client.companyName, email: client.email, role: 'client' },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// ---------- Recruiter (belongs to a client company) ----------
async function registerRecruiter(req, res) {
  if (!handleValidation(req, res)) return;
  const { clientId, fullName, email, password, title } = req.body;

  try {
    const client = await Client.findByPk(clientId);
    if (!client) return res.status(400).json({ error: 'Unknown clientId — the company must exist first' });

    const existing = await Recruiter.findOne({ where: { email } });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    // the first HR account for a company automatically becomes an admin,
    // so there's always someone able to invite the rest of the team
    const hasAnyRecruiter = await Recruiter.count({ where: { clientId } });
    const isAdmin = hasAnyRecruiter === 0;

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const recruiter = await Recruiter.create({ clientId, fullName, email, passwordHash, title, isAdmin });

    const token = signToken({ id: recruiter.id, role: 'recruiter' });
    res.status(201).json({
      token,
      user: { id: recruiter.id, fullName: recruiter.fullName, email: recruiter.email, role: 'recruiter', clientId, isAdmin },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function loginRecruiter(req, res) {
  if (!handleValidation(req, res)) return;
  const { email, password } = req.body;

  try {
    const recruiter = await Recruiter.findOne({ where: { email } });
    if (!recruiter) return res.status(401).json({ error: 'Invalid email or password' });

    const match = await bcrypt.compare(password, recruiter.passwordHash);
    if (!match) return res.status(401).json({ error: 'Invalid email or password' });

    const token = signToken({ id: recruiter.id, role: 'recruiter' });
    res.json({
      token,
      user: {
        id: recruiter.id, fullName: recruiter.fullName, email: recruiter.email,
        role: 'recruiter', clientId: recruiter.clientId, isAdmin: recruiter.isAdmin,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// ---------- Current user (any role) ----------
async function me(req, res) {
  const { id, role } = req.user;
  try {
    let user;
    if (role === 'candidate') user = await Candidate.findByPk(id, { attributes: { exclude: ['passwordHash'] } });
    else if (role === 'client') user = await Client.findByPk(id, { attributes: { exclude: ['passwordHash'] } });
    else if (role === 'recruiter') user = await Recruiter.findByPk(id, { attributes: { exclude: ['passwordHash'] } });

    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: { ...user.toJSON(), role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  registerCandidate, loginCandidate,
  registerClient, loginClient,
  registerRecruiter, loginRecruiter,
  me,
};
