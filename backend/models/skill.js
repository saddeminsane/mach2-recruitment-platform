'use strict';
module.exports = (sequelize, DataTypes) => {
  const Skill = sequelize.define('Skill', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING, allowNull: false, unique: true },
  }, {
    tableName: 'skills',
    timestamps: false,
  });

  Skill.associate = (models) => {
    Skill.belongsToMany(models.Job, { through: 'JobSkills', foreignKey: 'skillId', otherKey: 'jobId', as: 'jobs' });
    Skill.belongsToMany(models.Application, { through: 'ApplicationSkills', foreignKey: 'skillId', otherKey: 'applicationId', as: 'applications' });
  };

  return Skill;
};
