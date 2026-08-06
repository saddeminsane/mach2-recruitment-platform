const { Notification } = require('../models');

async function notify({ recipientRole, recipientId = null, message, link = null }) {
  try {
    await Notification.create({ recipientRole, recipientId, message, link });
  } catch (err) {
    // Notifications are a nice-to-have — never let a failed notification break the main action
    console.error('Failed to create notification:', err.message);
  }
}

module.exports = { notify };
