'use strict';
module.exports = (sequelize, DataTypes) => {
  const Partner = sequelize.define('Partner', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING, allowNull: false },
    website: { type: DataTypes.STRING, allowNull: true },
    logoPath: { type: DataTypes.STRING, allowNull: true },
  }, {
    tableName: 'partners',
    timestamps: true,
  });

  return Partner;
};
