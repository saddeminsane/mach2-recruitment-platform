'use strict';
module.exports = (sequelize, DataTypes) => {
  const Note = sequelize.define('Note', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    applicationId: { type: DataTypes.INTEGER, allowNull: false },
    recruiterId: { type: DataTypes.INTEGER, allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
  }, {
    tableName: 'notes',
    timestamps: true,
  });

  Note.associate = (models) => {
    Note.belongsTo(models.Application, { foreignKey: 'applicationId', as: 'application' });
    Note.belongsTo(models.Recruiter, { foreignKey: 'recruiterId', as: 'recruiter' });
  };

  return Note;
};
