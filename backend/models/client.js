'use strict';
module.exports = (sequelize, DataTypes) => {
  const Client = sequelize.define('Client', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    companyName: { type: DataTypes.STRING, allowNull: false },
    contactName: { type: DataTypes.STRING, allowNull: true },
    email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
  }, {
    tableName: 'clients',
    timestamps: true,
  });

  Client.associate = (models) => {
    Client.hasMany(models.Project, { foreignKey: 'clientId', as: 'projects' });
  };

  return Client;
};
