'use strict';
module.exports = (sequelize, DataTypes) => {
  const Candidate = sequelize.define('Candidate', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    fullName: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    phone: { type: DataTypes.STRING, allowNull: true },
  }, {
    tableName: 'candidates',
    timestamps: true,
  });

  Candidate.associate = (models) => {
    Candidate.hasMany(models.Application, { foreignKey: 'candidateId', as: 'applications' });
  };

  return Candidate;
};
