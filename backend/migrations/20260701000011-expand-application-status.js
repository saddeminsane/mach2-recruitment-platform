'use strict';
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn('applications', 'status', {
      type: Sequelize.ENUM(
        'applied',
        'screening',
        'interview',
        'technical_interview',
        'hr_interview',
        'offer',
        'accepted',
        'rejected',
        'withdrawn'
      ),
      allowNull: false,
      defaultValue: 'applied',
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn('applications', 'status', {
      type: Sequelize.ENUM('submitted', 'under_review', 'interview', 'rejected', 'hired'),
      allowNull: false,
      defaultValue: 'submitted',
    });
  },
};
