'use strict';
module.exports = (sequelize, DataTypes) => {
  const Interview = sequelize.define('Interview', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    applicationId: { type: DataTypes.INTEGER, allowNull: false },
    recruiterId: { type: DataTypes.INTEGER, allowNull: false },
    type: {
      type: DataTypes.ENUM('screening', 'interview', 'technical_interview', 'hr_interview'),
      allowNull: false,
      defaultValue: 'interview',
    },
    scheduledAt: { type: DataTypes.DATE, allowNull: false },
    meetingLink: { type: DataTypes.STRING, allowNull: true },
    status: {
      type: DataTypes.ENUM('scheduled', 'completed', 'cancelled'),
      allowNull: false,
      defaultValue: 'scheduled',
    },
    feedback: { type: DataTypes.TEXT, allowNull: true },
  }, {
    tableName: 'interviews',
    timestamps: true,
  });

  Interview.associate = (models) => {
    Interview.belongsTo(models.Application, { foreignKey: 'applicationId', as: 'application' });
    Interview.belongsTo(models.Recruiter, { foreignKey: 'recruiterId', as: 'recruiter' });
  };

  return Interview;
};
