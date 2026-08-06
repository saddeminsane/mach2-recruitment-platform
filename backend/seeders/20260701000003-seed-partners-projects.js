'use strict';
const bcrypt = require('bcrypt');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const now = new Date();

    // ---------- Partners ----------
    const partners = [
      'Nordwind Logistics GmbH', 'Baltic Manufacturing AG', 'Rheinmetall Solutions',
      'AlpenTech Systems', 'Global Freight Partners', 'Sousse Digital Hub',
      'EuroCare Services', 'Meridian Consulting',
    ].map((name) => ({ name, website: null, logoPath: null, createdAt: now, updatedAt: now }));

    await queryInterface.bulkInsert('partners', partners, {});

    // ---------- Demo client account (for testing the client dashboard) ----------
    const passwordHash = await bcrypt.hash('demoClient123', 10);
    await queryInterface.bulkInsert('clients', [{
      companyName: 'Nordwind Logistics GmbH',
      contactName: 'Sarah Mills',
      email: 'demo-client@mach2.com',
      passwordHash,
      createdAt: now,
      updatedAt: now,
    }], {});

    const [[client]] = await queryInterface.sequelize.query(
      "SELECT id FROM clients WHERE email = 'demo-client@mach2.com';"
    );

    // ---------- Sample projects for that client ----------
    const projects = [
      {
        clientId: client.id,
        name: 'ERP Data Bridge',
        description: 'Middleware syncing order and customer data between the client ERP system and Mach2 business-support tools in near real time.',
        status: 'in_progress',
        createdAt: now, updatedAt: now,
      },
      {
        clientId: client.id,
        name: 'Multilingual Helpdesk Dashboard',
        description: 'A German/English/French ticketing dashboard giving support staff a single queue across all client accounts.',
        status: 'live',
        createdAt: now, updatedAt: now,
      },
      {
        clientId: client.id,
        name: 'Q2 Support Ticket Report',
        description: 'Quarterly reporting package covering ticket volume, response times, and staffing coverage.',
        status: 'delivered',
        createdAt: now, updatedAt: now,
      },
    ];

    await queryInterface.bulkInsert('projects', projects, {});
  },

  down: async (queryInterface) => {
    await queryInterface.bulkDelete('projects', null, {});
    await queryInterface.bulkDelete('clients', { email: 'demo-client@mach2.com' }, {});
    await queryInterface.bulkDelete('partners', null, {});
  },
};
