'use strict';
module.exports = (sequelize, DataTypes) => {
  const Recruiter = sequelize.define('Recruiter', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    clientId: { type: DataTypes.INTEGER, allowNull: false },
    fullName: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    title: { type: DataTypes.STRING, allowNull: true }, // e.g. "HR Manager"
    isAdmin: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }, // can create/remove other HR accounts
  }, {
    tableName: 'recruiters',
    timestamps: true,
  });

  Recruiter.associate = (models) => {
    Recruiter.belongsTo(models.Client, { foreignKey: 'clientId', as: 'client' });
    Recruiter.hasMany(models.Note, { foreignKey: 'recruiterId', as: 'notes' });
  };

  return Recruiter;
};
