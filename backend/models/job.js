'use strict';
module.exports = (sequelize, DataTypes) => {
  const Job = sequelize.define('Job', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING, allowNull: false },
    type: { type: DataTypes.STRING, allowNull: false, defaultValue: 'Full-time' },
    location: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  }, {
    tableName: 'jobs',
    timestamps: true,
  });

  Job.associate = (models) => {
    Job.hasMany(models.Application, { foreignKey: 'jobId', as: 'applications' });
    Job.belongsToMany(models.Skill, { through: 'JobSkills', foreignKey: 'jobId', otherKey: 'skillId', as: 'skills' });
  };

  return Job;
};
