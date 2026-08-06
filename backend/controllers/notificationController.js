const { Notification } = require('../models');
const { Op } = require('sequelize');

// GET /api/notifications/me
async function myNotifications(req, res) {
  try {
    const notifications = await Notification.findAll({
      where: {
        recipientRole: req.user.role,
        [Op.or]: [{ recipientId: req.user.id }, { recipientId: null }],
      },
      order: [['createdAt', 'DESC']],
      limit: 30,
    });
    res.json({ notifications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// PATCH /api/notifications/:id/read
async function markRead(req, res) {
  try {
    const notification = await Notification.findByPk(req.params.id);
    if (!notification) return res.status(404).json({ error: 'Notification not found' });
    if (notification.recipientRole !== req.user.role) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    notification.isRead = true;
    await notification.save();
    res.json({ notification });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { myNotifications, markRead };
