'use strict';
const bcrypt = require('bcrypt');

module.exports = {
  up: async (queryInterface) => {
    const [[client]] = await queryInterface.sequelize.query(
      "SELECT id FROM clients WHERE email = 'demo-client@mach2.com';"
    );
    if (!client) {
      throw new Error('Demo client not found — run the partners/projects seeder first.');
    }

    const passwordHash = await bcrypt.hash('demoRecruiter123', 10);
    await queryInterface.bulkInsert('recruiters', [{
      clientId: client.id,
      fullName: 'Sarah Mills',
      email: 'demo-recruiter@mach2.com',
      passwordHash,
      title: 'HR Manager',
      isAdmin: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }], {});
  },

  down: async (queryInterface) => {
    await queryInterface.bulkDelete('recruiters', { email: 'demo-recruiter@mach2.com' }, {});
  },
};
