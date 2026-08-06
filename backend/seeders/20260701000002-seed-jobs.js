'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const now = new Date();

    const jobs = [
      {
        title: 'Junior Software Engineer',
        type: 'Full-time',
        location: 'Sousse (on-site)',
        description: 'Build and maintain internal tools and client-facing web applications used across our engineering and business-support teams. You will work closely with senior engineers on real production features from day one.',
        isActive: true, createdAt: now, updatedAt: now,
      },
      {
        title: 'ERP / CRM Integration Specialist',
        type: 'Full-time',
        location: 'Sousse (on-site)',
        description: 'Configure and connect ERP/CRM systems for our client base, translating business-support workflows into reliable, automated data flows between platforms.',
        isActive: true, createdAt: now, updatedAt: now,
      },
      {
        title: 'IT Support & Helpdesk Technician',
        type: 'Full-time',
        location: 'Sousse (on-site)',
        description: 'Be the first line of technical support for our internal teams and client accounts — resolving hardware, software, and network issues quickly and clearly.',
        isActive: true, createdAt: now, updatedAt: now,
      },
      {
        title: 'QA / Test Automation Engineer',
        type: 'Full-time',
        location: 'Sousse (on-site)',
        description: 'Design and maintain automated test suites for the platforms our IT department ships, keeping releases reliable for clients across Europe.',
        isActive: true, createdAt: now, updatedAt: now,
      },
      {
        title: 'Kaufmannischer Sachbearbeiter (Business Support)',
        type: 'Full-time',
        location: 'Sousse Zentrum (on-site)',
        description: 'Handle day-to-day business-support and back-office tasks for our German-speaking clients — written and phone correspondence, order handling, and admin coordination.',
        isActive: true, createdAt: now, updatedAt: now,
      },
      {
        title: 'DevOps Engineer',
        type: 'Full-time',
        location: 'Sousse (on-site) / Hybrid',
        description: 'Own the infrastructure and deployment pipelines behind our internal platforms and client integrations — keeping systems fast, secure, and easy to ship to.',
        isActive: true, createdAt: now, updatedAt: now,
      },
    ];

    await queryInterface.bulkInsert('jobs', jobs, {});

    // Fetch the inserted jobs and all skills so we can link them by name
    const [insertedJobs] = await queryInterface.sequelize.query('SELECT id, title FROM jobs;');
    const [allSkills] = await queryInterface.sequelize.query('SELECT id, name FROM skills;');
    const skillIdByName = Object.fromEntries(allSkills.map((s) => [s.name, s.id]));
    const jobIdByTitle = Object.fromEntries(insertedJobs.map((j) => [j.title, j.id]));

    const jobSkillMap = {
      'Junior Software Engineer': ['JavaScript', 'React'],
      'ERP / CRM Integration Specialist': ['SQL', 'ERP Systems', 'German'],
      'IT Support & Helpdesk Technician': ['Networking', 'Linux', 'English'],
      'QA / Test Automation Engineer': ['Test Automation', 'CI/CD', 'JavaScript'],
      'Kaufmannischer Sachbearbeiter (Business Support)': ['German', 'English', 'MS Office'],
      'DevOps Engineer': ['CI/CD', 'Cloud (AWS/Azure)', 'Linux'],
    };

    const jobSkillRows = [];
    for (const [title, skillNames] of Object.entries(jobSkillMap)) {
      const jobId = jobIdByTitle[title];
      for (const name of skillNames) {
        const skillId = skillIdByName[name];
        if (jobId && skillId) {
          jobSkillRows.push({ jobId, skillId, createdAt: now, updatedAt: now });
        }
      }
    }

    if (jobSkillRows.length) {
      await queryInterface.bulkInsert('JobSkills', jobSkillRows, {});
    }
  },

  down: async (queryInterface) => {
    await queryInterface.bulkDelete('JobSkills', null, {});
    await queryInterface.bulkDelete('jobs', null, {});
  },
};
