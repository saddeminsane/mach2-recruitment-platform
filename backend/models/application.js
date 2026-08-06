'use strict';
module.exports = (sequelize, DataTypes) => {
  const Application = sequelize.define('Application', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    jobId: { type: DataTypes.INTEGER, allowNull: false },
    candidateId: { type: DataTypes.INTEGER, allowNull: true }, // nullable: allows guest applications
    fullName: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, validate: { isEmail: true } },
    phone: { type: DataTypes.STRING, allowNull: true },
    cvPath: { type: DataTypes.STRING, allowNull: true },
    message: { type: DataTypes.TEXT, allowNull: true },
    status: {
      type: DataTypes.ENUM(
        'applied', 'screening', 'interview', 'technical_interview',
        'hr_interview', 'offer', 'accepted', 'rejected', 'withdrawn'
      ),
      allowNull: false,
      defaultValue: 'applied',
    },
  }, {
    tableName: 'applications',
    timestamps: true,
  });

  Application.associate = (models) => {
    Application.belongsTo(models.Job, { foreignKey: 'jobId', as: 'job' });
    Application.belongsTo(models.Candidate, { foreignKey: 'candidateId', as: 'candidate' });
    Application.belongsToMany(models.Skill, { through: 'ApplicationSkills', foreignKey: 'applicationId', otherKey: 'skillId', as: 'skills' });
    Application.hasMany(models.Note, { foreignKey: 'applicationId', as: 'notes' });
    Application.hasMany(models.Interview, { foreignKey: 'applicationId', as: 'interviews' });
    Application.hasMany(models.Message, { foreignKey: 'applicationId', as: 'messages' });
  };

  return Application;
};
