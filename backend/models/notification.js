'use strict';
module.exports = (sequelize, DataTypes) => {
  const Notification = sequelize.define('Notification', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    // Who this is for. recipientId = null means "broadcast to every recruiter"
    // (used when a candidate messages in, since jobs aren't assigned to a specific recruiter).
    recipientRole: { type: DataTypes.ENUM('candidate', 'recruiter'), allowNull: false },
    recipientId: { type: DataTypes.INTEGER, allowNull: true },
    message: { type: DataTypes.STRING, allowNull: false },
    link: { type: DataTypes.STRING, allowNull: true },
    isRead: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  }, {
    tableName: 'notifications',
    timestamps: true,
  });

  return Notification;
};
