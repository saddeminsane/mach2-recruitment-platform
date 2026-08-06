'use strict';
module.exports = {
  up: async (queryInterface) => {
    const skills = [
      'JavaScript', 'React', 'Node.js', 'SQL', 'ERP Systems', 'CRM',
      'Networking', 'Linux', 'CI/CD', 'Cloud (AWS/Azure)', 'German',
      'English', 'MS Office', 'Test Automation',
    ].map((name) => ({ name }));
    await queryInterface.bulkInsert('skills', skills, {});
  },
  down: async (queryInterface) => {
    await queryInterface.bulkDelete('skills', null, {});
  },
};
