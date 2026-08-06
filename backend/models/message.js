'use strict';
module.exports = (sequelize, DataTypes) => {
  const Message = sequelize.define('Message', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    applicationId: { type: DataTypes.INTEGER, allowNull: false },
    senderRole: { type: DataTypes.ENUM('candidate', 'recruiter'), allowNull: false },
    senderId: { type: DataTypes.INTEGER, allowNull: false },
    senderName: { type: DataTypes.STRING, allowNull: false }, // snapshot at send time, avoids polymorphic joins
    content: { type: DataTypes.TEXT, allowNull: false },
  }, {
    tableName: 'messages',
    timestamps: true,
  });

  Message.associate = (models) => {
    Message.belongsTo(models.Application, { foreignKey: 'applicationId', as: 'application' });
  };

  return Message;
};
