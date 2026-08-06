let HR_TOKEN = null;
let HR_IS_ADMIN = false;
let HR_CURRENT_JOB_ID = null;
let HR_CURRENT_APP_ID = null;

const STATUS_LABEL_HR = {
  applied: 'Applied', screening: 'Screening', interview: 'Interview',
  technical_interview: 'Technical Interview', hr_interview: 'HR Interview',
  offer: 'Offer', accepted: 'Accepted', rejected: 'Rejected', withdrawn: 'Withdrawn',
};
const STATUS_PILL_HR = {
  applied: 'applied', screening: 'review', interview: 'interview',
  technical_interview: 'interview', hr_interview: 'interview',
  offer: 'offer', accepted: 'done', rejected: 'rejected', withdrawn: 'done',
};

function hrShowView(view) {
  ['hr-login-section', 'hr-jobs-view', 'hr-applicants-view'].forEach(id => {
    document.getElementById(id).style.display = id === view ? '' : 'none';
  });
}

function hrApplyAdminUI() {
  const teamTabBtn = document.querySelector('#hr-manage-panel .manage-toggle button[data-manage="team"]');
  if (teamTabBtn) teamTabBtn.style.display = HR_IS_ADMIN ? '' : 'none';
}

async function hrRefreshIsAdmin() {
  try {
    const res = await fetch(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${HR_TOKEN}` } });
    const data = await res.json();
    if (res.ok) HR_IS_ADMIN = !!data.user.isAdmin;
  } catch (err) { /* keep previous value */ }
  hrApplyAdminUI();
}

document.addEventListener('DOMContentLoaded', () => {
  // restore session if a recruiter token is already saved
  const savedToken = localStorage.getItem('mach2_hr_token');
  if (savedToken) {
    HR_TOKEN = savedToken;
    hrShowView('hr-jobs-view');
    hrLoadJobs(); hrLoadNotifications();
    hrRefreshIsAdmin();
  }

  document.getElementById('recruiter-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const email = form.querySelector('input[type="email"]').value;
    const password = form.querySelector('input[type="password"]').value;

    try {
      const res = await fetch(`${API_BASE}/auth/recruiter/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        showAuthError(form, data.error || (data.errors && data.errors[0]?.msg) || 'Login failed');
        return;
      }
      HR_TOKEN = data.token;
      HR_IS_ADMIN = !!data.user.isAdmin;
      localStorage.setItem('mach2_hr_token', HR_TOKEN);
      hrShowView('hr-jobs-view');
      hrApplyAdminUI();
      hrLoadJobs(); hrLoadNotifications();
    } catch (err) {
      showAuthError(form, `Could not reach the server at ${API_BASE}.`);
    }
  });


  document.getElementById('hr-logout')?.addEventListener('click', hrLogout);
  document.getElementById('hr-logout-2')?.addEventListener('click', hrLogout);
  document.getElementById('hr-back-to-jobs')?.addEventListener('click', () => {
    hrShowView('hr-jobs-view');
  });

  document.getElementById('hr-detail-close')?.addEventListener('click', hrCloseDetail);
  document.getElementById('hr-detail-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'hr-detail-modal') hrCloseDetail();
  });

  document.getElementById('hr-status-save')?.addEventListener('click', hrSaveStatus);
  document.getElementById('hr-note-save')?.addEventListener('click', hrSaveNote);
  document.getElementById('hr-interview-save')?.addEventListener('click', hrScheduleInterview);
  document.getElementById('hr-message-save')?.addEventListener('click', hrSendMessage);

  document.getElementById('hr-notif-toggle')?.addEventListener('click', async () => {
    const panel = document.getElementById('hr-notif-panel');
    if (panel.style.display === 'none') {
      await hrLoadNotifications();
      panel.style.display = '';
    } else {
      panel.style.display = 'none';
    }
  });

  document.getElementById('hr-manage-toggle')?.addEventListener('click', async () => {
    const panel = document.getElementById('hr-manage-panel');
    if (panel.style.display === 'none') {
      panel.style.display = '';
      hrLoadPartnersList();
      hrLoadProjectsList();
      hrLoadClientsForPicker();
      hrLoadTeamList();
    } else {
      panel.style.display = 'none';
    }
  });

  document.querySelectorAll('#hr-manage-panel .manage-toggle button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#hr-manage-panel .manage-toggle button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('#hr-manage-panel .manage-panel').forEach(p => p.classList.remove('active'));
      document.getElementById(`manage-${btn.dataset.manage}`).classList.add('active');
    });
  });

  document.getElementById('hr-job-create-save')?.addEventListener('click', hrSaveJob);
  document.getElementById('hr-job-cancel-edit')?.addEventListener('click', hrCancelJobEdit);
  document.getElementById('hr-partner-save')?.addEventListener('click', hrSavePartner);
  document.getElementById('hr-partner-cancel-edit')?.addEventListener('click', hrCancelPartnerEdit);
  document.getElementById('hr-project-save')?.addEventListener('click', hrSaveProject);
  document.getElementById('hr-project-cancel-edit')?.addEventListener('click', hrCancelProjectEdit);
  document.getElementById('hr-team-save')?.addEventListener('click', hrSaveTeamMember);

  document.getElementById('hr-reports-toggle')?.addEventListener('click', async () => {
    const panel = document.getElementById('hr-reports-panel');
    if (panel.style.display === 'none') {
      await hrLoadReports();
      panel.style.display = '';
    } else {
      panel.style.display = 'none';
    }
  });
});

async function hrSaveJob() {
  const editId = document.getElementById('hr-job-edit-id').value;
  const title = document.getElementById('hr-job-title-input').value.trim();
  const type = document.getElementById('hr-job-type-input').value.trim();
  const location = document.getElementById('hr-job-location-input').value.trim();
  const description = document.getElementById('hr-job-desc-input').value.trim();
  const skills = document.getElementById('hr-job-skills-input').value.trim();
  const msg = document.getElementById('hr-job-create-msg');
  const btn = document.getElementById('hr-job-create-save');

  if (!title || !location || !description) {
    msg.classList.add('show'); msg.textContent = 'Title, location, and description are required.';
    return;
  }

  btn.disabled = true; btn.textContent = editId ? 'Saving…' : 'Creating…';
  try {
    const url = editId ? `${API_BASE}/recruiter/jobs/${editId}` : `${API_BASE}/recruiter/jobs`;
    const method = editId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${HR_TOKEN}` },
      body: JSON.stringify({ title, type, location, description, skills }),
    });
    const data = await res.json();
    if (!res.ok) {
      msg.classList.add('show');
      msg.textContent = (data.errors && data.errors[0]?.msg) || data.error || 'Could not save job';
      return;
    }
    msg.classList.add('show');
    msg.style.color = 'var(--signal)';
    msg.textContent = `"${data.job.title}" ${editId ? 'updated' : 'created'}.`;
    hrCancelJobEdit();
    hrLoadJobs();
  } catch (err) {
    msg.classList.add('show'); msg.textContent = 'Could not reach the server.';
  } finally {
    btn.disabled = false; btn.textContent = editId ? 'Save changes' : 'Create job';
  }
}

function hrEditJob(job) {
  document.getElementById('hr-manage-panel').style.display = '';
  document.querySelectorAll('#hr-manage-panel .manage-toggle button').forEach(b => b.classList.remove('active'));
  document.querySelector('#hr-manage-panel .manage-toggle button[data-manage="jobs"]').classList.add('active');
  document.querySelectorAll('#hr-manage-panel .manage-panel').forEach(p => p.classList.remove('active'));
  document.getElementById('manage-jobs').classList.add('active');

  document.getElementById('hr-job-edit-id').value = job.id;
  document.getElementById('hr-job-title-input').value = job.title;
  document.getElementById('hr-job-type-input').value = job.type;
  document.getElementById('hr-job-location-input').value = job.location;
  document.getElementById('hr-job-desc-input').value = job.description;
  document.getElementById('hr-job-skills-input').value = (job.skills || []).map(s => s.name).join(', ');
  document.getElementById('hr-job-form-title').textContent = `Edit "${job.title}"`;
  document.getElementById('hr-job-create-save').textContent = 'Save changes';
  document.getElementById('hr-job-cancel-edit').style.display = '';
  window.scrollTo({ top: document.getElementById('hr-manage-panel').offsetTop - 100, behavior: 'smooth' });
}

function hrCancelJobEdit() {
  document.getElementById('hr-job-edit-id').value = '';
  document.getElementById('hr-job-title-input').value = '';
  document.getElementById('hr-job-type-input').value = 'Full-time';
  document.getElementById('hr-job-location-input').value = 'Sousse (on-site)';
  document.getElementById('hr-job-desc-input').value = '';
  document.getElementById('hr-job-skills-input').value = '';
  document.getElementById('hr-job-form-title').textContent = 'Create a new job';
  document.getElementById('hr-job-create-save').textContent = 'Create job';
  document.getElementById('hr-job-cancel-edit').style.display = 'none';
}

async function hrDeleteJob(jobId, title) {
  if (!confirm(`Delete "${title}"? This also deletes all its applications. This can't be undone.`)) return;
  try {
    const res = await fetch(`${API_BASE}/recruiter/jobs/${jobId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${HR_TOKEN}` },
    });
    if (!res.ok) { const d = await res.json(); alert(d.error || 'Could not delete job'); return; }
    hrLoadJobs();
  } catch (err) {
    alert('Could not reach the server.');
  }
}

async function hrToggleJobActive(jobId, makeActive) {
  try {
    const res = await fetch(`${API_BASE}/recruiter/jobs/${jobId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${HR_TOKEN}` },
      body: JSON.stringify({ isActive: makeActive }),
    });
    if (!res.ok) { const d = await res.json(); alert(d.error || 'Could not update job'); return; }
    hrLoadJobs();
  } catch (err) {
    alert('Could not reach the server.');
  }
}

async function hrLoadPartnersList() {
  const list = document.getElementById('hr-partners-list');
  list.innerHTML = '<p style="color:var(--text-lo)">Loading…</p>';
  try {
    const res = await fetch(`${API_BASE}/partners`);
    const data = await res.json();
    if (!data.partners.length) { list.innerHTML = '<p style="color:var(--text-lo)">No partners yet.</p>'; return; }

    list.innerHTML = data.partners.map(p => `
      <div class="job-row">
        <div>
          <h3>${p.name}</h3>
          ${p.website ? `<div class="job-meta"><span>${p.website}</span></div>` : ''}
        </div>
        <div class="job-row-right" style="display:flex;gap:8px;">
          <button class="btn btn-secondary btn-sm" data-edit-partner="${p.id}">Edit</button>
          <button class="btn btn-secondary btn-sm" data-delete-partner="${p.id}" style="color:var(--danger);">Delete</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('button[data-edit-partner]').forEach(btn => {
      const p = data.partners.find(x => String(x.id) === btn.dataset.editPartner);
      btn.addEventListener('click', () => hrEditPartner(p));
    });
    list.querySelectorAll('button[data-delete-partner]').forEach(btn => {
      const p = data.partners.find(x => String(x.id) === btn.dataset.deletePartner);
      btn.addEventListener('click', () => hrDeletePartner(p.id, p.name));
    });
  } catch (err) {
    list.innerHTML = '<p style="color:var(--text-lo)">Could not reach the server.</p>';
  }
}

async function hrSavePartner() {
  const editId = document.getElementById('hr-partner-edit-id').value;
  const name = document.getElementById('hr-partner-name-input').value.trim();
  const website = document.getElementById('hr-partner-website-input').value.trim();
  const msg = document.getElementById('hr-partner-msg');
  const btn = document.getElementById('hr-partner-save');

  if (!name) { msg.classList.add('show'); msg.textContent = 'Partner name is required.'; return; }

  btn.disabled = true;
  try {
    const url = editId ? `${API_BASE}/recruiter/partners/${editId}` : `${API_BASE}/recruiter/partners`;
    const method = editId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${HR_TOKEN}` },
      body: JSON.stringify({ name, website }),
    });
    const data = await res.json();
    if (!res.ok) {
      msg.classList.add('show');
      msg.textContent = (data.errors && data.errors[0]?.msg) || data.error || 'Could not save partner';
      return;
    }
    msg.classList.add('show'); msg.style.color = 'var(--signal)';
    msg.textContent = `"${data.partner.name}" ${editId ? 'updated' : 'added'}.`;
    hrCancelPartnerEdit();
    hrLoadPartnersList();
  } catch (err) {
    msg.classList.add('show'); msg.textContent = 'Could not reach the server.';
  } finally {
    btn.disabled = false;
  }
}

function hrEditPartner(partner) {
  document.getElementById('hr-partner-edit-id').value = partner.id;
  document.getElementById('hr-partner-name-input').value = partner.name;
  document.getElementById('hr-partner-website-input').value = partner.website || '';
  document.getElementById('hr-partner-form-title').textContent = `Edit "${partner.name}"`;
  document.getElementById('hr-partner-save').textContent = 'Save changes';
  document.getElementById('hr-partner-cancel-edit').style.display = '';
}

function hrCancelPartnerEdit() {
  document.getElementById('hr-partner-edit-id').value = '';
  document.getElementById('hr-partner-name-input').value = '';
  document.getElementById('hr-partner-website-input').value = '';
  document.getElementById('hr-partner-form-title').textContent = 'Add a partner';
  document.getElementById('hr-partner-save').textContent = 'Add partner';
  document.getElementById('hr-partner-cancel-edit').style.display = 'none';
}

async function hrDeletePartner(id, name) {
  if (!confirm(`Delete partner "${name}"?`)) return;
  try {
    const res = await fetch(`${API_BASE}/recruiter/partners/${id}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${HR_TOKEN}` },
    });
    if (!res.ok) { const d = await res.json(); alert(d.error || 'Could not delete partner'); return; }
    hrLoadPartnersList();
  } catch (err) {
    alert('Could not reach the server.');
  }
}

async function hrLoadTeamList() {
  const list = document.getElementById('hr-team-list');
  list.innerHTML = '<p style="color:var(--text-lo)">Loading…</p>';
  try {
    const res = await fetch(`${API_BASE}/recruiter/team`, { headers: { Authorization: `Bearer ${HR_TOKEN}` } });
    const data = await res.json();
    if (!res.ok) { list.innerHTML = '<p style="color:var(--text-lo)">Could not load the team.</p>'; return; }

    HR_IS_ADMIN = !!data.meIsAdmin;
    hrApplyAdminUI();
    document.getElementById('hr-team-form-wrap').style.display = HR_IS_ADMIN ? '' : 'none';
    if (!HR_IS_ADMIN) {
      const note = document.getElementById('hr-team-noadmin-note');
      if (note) note.style.display = '';
    }

    if (!data.team.length) { list.innerHTML = '<p style="color:var(--text-lo)">No colleagues yet.</p>'; return; }

    list.innerHTML = data.team.map(t => `
      <div class="job-row">
        <div>
          <h3>${t.fullName}${t.id === data.meId ? ' <span style="color:var(--text-lo);font-weight:400;">(you)</span>' : ''}${t.isAdmin ? ' <span class="pill offer" style="margin-left:4px;">Admin</span>' : ''}</h3>
          <div class="job-meta"><span>${t.email}</span>${t.title ? `<span>${t.title}</span>` : ''}</div>
        </div>
        ${(t.id === data.meId || !HR_IS_ADMIN) ? '' : `
        <div class="job-row-right" style="display:flex;gap:8px;">
          <button class="btn btn-secondary btn-sm" data-delete-team="${t.id}" style="color:var(--danger);">Remove</button>
        </div>`}
      </div>
    `).join('');

    list.querySelectorAll('button[data-delete-team]').forEach(btn => {
      const t = data.team.find(x => String(x.id) === btn.dataset.deleteTeam);
      btn.addEventListener('click', () => hrDeleteTeamMember(t.id, t.fullName));
    });
  } catch (err) {
    list.innerHTML = '<p style="color:var(--text-lo)">Could not reach the server.</p>';
  }
}

async function hrSaveTeamMember() {
  const fullName = document.getElementById('hr-team-name-input').value.trim();
  const email = document.getElementById('hr-team-email-input').value.trim();
  const title = document.getElementById('hr-team-title-input').value.trim();
  const password = document.getElementById('hr-team-password-input').value;
  const isAdmin = document.getElementById('hr-team-admin-input').checked;
  const msg = document.getElementById('hr-team-msg');
  const btn = document.getElementById('hr-team-save');

  if (!fullName || !email || password.length < 6) {
    msg.classList.add('show');
    msg.textContent = 'Full name, a valid email, and a password of at least 6 characters are required.';
    return;
  }

  btn.disabled = true;
  try {
    const res = await fetch(`${API_BASE}/recruiter/team`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${HR_TOKEN}` },
      body: JSON.stringify({ fullName, email, password, title, isAdmin }),
    });
    const data = await res.json();
    if (!res.ok) {
      msg.classList.add('show');
      msg.textContent = (data.errors && data.errors[0]?.msg) || data.error || 'Could not create the account';
      return;
    }
    msg.classList.add('show'); msg.style.color = 'var(--signal)';
    msg.textContent = `"${data.recruiter.fullName}" can now sign in with the password you set.`;
    document.getElementById('hr-team-name-input').value = '';
    document.getElementById('hr-team-email-input').value = '';
    document.getElementById('hr-team-title-input').value = '';
    document.getElementById('hr-team-password-input').value = '';
    document.getElementById('hr-team-admin-input').checked = false;
    hrLoadTeamList();
  } catch (err) {
    msg.classList.add('show'); msg.textContent = 'Could not reach the server.';
  } finally {
    btn.disabled = false;
  }
}

async function hrDeleteTeamMember(id, name) {
  if (!confirm(`Remove HR access for "${name}"?`)) return;
  try {
    const res = await fetch(`${API_BASE}/recruiter/team/${id}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${HR_TOKEN}` },
    });
    if (!res.ok) { const d = await res.json(); alert(d.error || 'Could not remove this account'); return; }
    hrLoadTeamList();
  } catch (err) {
    alert('Could not reach the server.');
  }
}

async function hrLoadClientsForPicker() {
  const select = document.getElementById('hr-project-client-select');
  try {
    const res = await fetch(`${API_BASE}/recruiter/clients`, { headers: { Authorization: `Bearer ${HR_TOKEN}` } });
    const data = await res.json();
    if (!res.ok) { select.innerHTML = '<option value="">Could not load clients</option>'; return; }
    if (!data.clients.length) { select.innerHTML = '<option value="">No client companies yet</option>'; return; }
    select.innerHTML = data.clients.map(c => `<option value="${c.id}">${c.companyName}</option>`).join('');
  } catch (err) {
    select.innerHTML = '<option value="">Could not reach the server</option>';
  }
}

const PROJECT_STATUS_LABEL_HR = { planning: 'Planning', in_progress: 'In progress', live: 'Live', delivered: 'Delivered' };

async function hrLoadProjectsList() {
  const list = document.getElementById('hr-projects-list');
  list.innerHTML = '<p style="color:var(--text-lo)">Loading…</p>';
  try {
    const res = await fetch(`${API_BASE}/projects`);
    const data = await res.json();
    if (!data.projects.length) { list.innerHTML = '<p style="color:var(--text-lo)">No projects yet.</p>'; return; }

    list.innerHTML = data.projects.map(p => `
      <div class="job-row">
        <div>
          <h3>${p.name}</h3>
          <div class="job-meta"><span>${p.client?.companyName || 'No client'}</span><span>${PROJECT_STATUS_LABEL_HR[p.status] || p.status}</span></div>
        </div>
        <div class="job-row-right" style="display:flex;gap:8px;">
          <button class="btn btn-secondary btn-sm" data-edit-project="${p.id}">Edit</button>
          <button class="btn btn-secondary btn-sm" data-delete-project="${p.id}" style="color:var(--danger);">Delete</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('button[data-edit-project]').forEach(btn => {
      const p = data.projects.find(x => String(x.id) === btn.dataset.editProject);
      btn.addEventListener('click', () => hrEditProject(p));
    });
    list.querySelectorAll('button[data-delete-project]').forEach(btn => {
      const p = data.projects.find(x => String(x.id) === btn.dataset.deleteProject);
      btn.addEventListener('click', () => hrDeleteProject(p.id, p.name));
    });
  } catch (err) {
    list.innerHTML = '<p style="color:var(--text-lo)">Could not reach the server.</p>';
  }
}

async function hrSaveProject() {
  const editId = document.getElementById('hr-project-edit-id').value;
  const clientId = document.getElementById('hr-project-client-select').value;
  const name = document.getElementById('hr-project-name-input').value.trim();
  const description = document.getElementById('hr-project-desc-input').value.trim();
  const status = document.getElementById('hr-project-status-select').value;
  const msg = document.getElementById('hr-project-msg');
  const btn = document.getElementById('hr-project-save');

  if (!name || !clientId) { msg.classList.add('show'); msg.textContent = 'Client and project name are required.'; return; }

  btn.disabled = true;
  try {
    const url = editId ? `${API_BASE}/recruiter/projects/${editId}` : `${API_BASE}/recruiter/projects`;
    const method = editId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${HR_TOKEN}` },
      body: JSON.stringify({ clientId, name, description, status }),
    });
    const data = await res.json();
    if (!res.ok) {
      msg.classList.add('show');
      msg.textContent = (data.errors && data.errors[0]?.msg) || data.error || 'Could not save project';
      return;
    }
    msg.classList.add('show'); msg.style.color = 'var(--signal)';
    msg.textContent = `"${data.project.name}" ${editId ? 'updated' : 'added'}.`;
    hrCancelProjectEdit();
    hrLoadProjectsList();
  } catch (err) {
    msg.classList.add('show'); msg.textContent = 'Could not reach the server.';
  } finally {
    btn.disabled = false;
  }
}

function hrEditProject(project) {
  document.getElementById('hr-project-edit-id').value = project.id;
  document.getElementById('hr-project-client-select').value = project.clientId;
  document.getElementById('hr-project-name-input').value = project.name;
  document.getElementById('hr-project-desc-input').value = project.description || '';
  document.getElementById('hr-project-status-select').value = project.status;
  document.getElementById('hr-project-form-title').textContent = `Edit "${project.name}"`;
  document.getElementById('hr-project-save').textContent = 'Save changes';
  document.getElementById('hr-project-cancel-edit').style.display = '';
}

function hrCancelProjectEdit() {
  document.getElementById('hr-project-edit-id').value = '';
  document.getElementById('hr-project-name-input').value = '';
  document.getElementById('hr-project-desc-input').value = '';
  document.getElementById('hr-project-status-select').value = 'planning';
  document.getElementById('hr-project-form-title').textContent = 'Add a project';
  document.getElementById('hr-project-save').textContent = 'Add project';
  document.getElementById('hr-project-cancel-edit').style.display = 'none';
}

async function hrDeleteProject(id, name) {
  if (!confirm(`Delete project "${name}"?`)) return;
  try {
    const res = await fetch(`${API_BASE}/recruiter/projects/${id}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${HR_TOKEN}` },
    });
    if (!res.ok) { const d = await res.json(); alert(d.error || 'Could not delete project'); return; }
    hrLoadProjectsList();
  } catch (err) {
    alert('Could not reach the server.');
  }
}

async function hrLoadReports() {
  const funnelEl = document.getElementById('hr-report-funnel');
  const tthEl = document.getElementById('hr-report-tth');
  const topJobsEl = document.getElementById('hr-report-topjobs');
  funnelEl.innerHTML = '<p style="color:var(--text-lo)">Loading…</p>';

  try {
    const res = await fetch(`${API_BASE}/recruiter/reports/summary`, { headers: { Authorization: `Bearer ${HR_TOKEN}` } });
    const data = await res.json();
    if (!res.ok) { funnelEl.innerHTML = `<p style="color:var(--danger)">${data.error}</p>`; return; }

    const pipelineOrder = ['applied', 'screening', 'interview', 'technical_interview', 'hr_interview', 'offer'];
    funnelEl.innerHTML = pipelineOrder.map(stage => `
      <div class="pipeline-stage">
        <b>${data.funnel[stage] || 0}</b>
        <span>${STATUS_LABEL_HR[stage]}</span>
      </div>
    `).join('');

    tthEl.textContent = data.avgTimeToHireDays !== null
      ? `${data.avgTimeToHireDays} days on average, based on ${data.hiredCount} hire${data.hiredCount === 1 ? '' : 's'}.`
      : 'No hires recorded yet.';

    topJobsEl.innerHTML = data.topJobs.map(j => `<div style="margin-bottom:6px;">${j.title} — <strong style="color:var(--signal);">${j.count}</strong></div>`).join('');

    document.getElementById('hr-report-export').href = `${API_BASE}/recruiter/reports/export`;
    document.getElementById('hr-report-export').onclick = (e) => {
      e.preventDefault();
      fetch(`${API_BASE}/recruiter/reports/export`, { headers: { Authorization: `Bearer ${HR_TOKEN}` } })
        .then(r => r.blob())
        .then(blob => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url; a.download = 'applications.csv';
          a.click();
          URL.revokeObjectURL(url);
        });
    };
  } catch (err) {
    funnelEl.innerHTML = '<p style="color:var(--text-lo)">Could not reach the server.</p>';
  }
}

async function hrSendMessage() {
  const input = document.getElementById('hr-message-input');
  const content = input.value.trim();
  if (!content || !HR_CURRENT_APP_ID) return;

  try {
    const res = await fetch(`${API_BASE}/applications/${HR_CURRENT_APP_ID}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${HR_TOKEN}` },
      body: JSON.stringify({ content }),
    });
    const data = await res.json();
    if (!res.ok) { alert((data.errors && data.errors[0]?.msg) || data.error || 'Could not send message'); return; }
    input.value = '';
    hrOpenDetail(HR_CURRENT_APP_ID);
  } catch (err) {
    alert('Could not reach the server.');
  }
}

async function hrLoadNotifications() {
  const panel = document.getElementById('hr-notif-panel');
  panel.innerHTML = 'Loading…';
  try {
    const res = await fetch(`${API_BASE}/notifications/me`, { headers: { Authorization: `Bearer ${HR_TOKEN}` } });
    const data = await res.json();
    if (!res.ok) { panel.innerHTML = `<p style="color:var(--danger)">${data.error}</p>`; return; }

    const unread = data.notifications.filter(n => !n.isRead).length;
    document.getElementById('hr-notif-count').textContent = unread ? `(${unread})` : '';

    panel.innerHTML = data.notifications.length
      ? data.notifications.map(n => `
          <div class="note-item" style="${n.isRead ? '' : 'border-color:var(--signal);'}">
            ${n.message}
            <div class="note-meta">${new Date(n.createdAt).toLocaleString('en-GB')}</div>
          </div>
        `).join('')
      : '<p style="color:var(--text-lo);font-size:13px;">No notifications yet.</p>';
  } catch (err) {
    panel.innerHTML = `<p style="color:var(--text-lo)">Could not reach the server.</p>`;
  }
}

function hrLogout() {
  HR_TOKEN = null;
  localStorage.removeItem('mach2_hr_token');
  hrShowView('hr-login-section');
}

async function hrLoadJobs() {
  const list = document.getElementById('hr-jobs-list');
  list.innerHTML = '<p style="color:var(--text-lo)">Loading jobs…</p>';

  try {
    const res = await fetch(`${API_BASE}/recruiter/jobs`, { headers: { Authorization: `Bearer ${HR_TOKEN}` } });
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 401) return hrLogout();
      list.innerHTML = `<p style="color:var(--danger)">${data.error || 'Could not load jobs'}</p>`;
      return;
    }

    if (!data.jobs.length) {
      list.innerHTML = '<p style="color:var(--text-lo)">No jobs posted yet.</p>';
      return;
    }

    list.innerHTML = data.jobs.map(job => `
      <div class="job-row">
        <div>
          <h3>${job.title} ${job.isActive ? '' : '<span style="color:var(--text-lo);font-size:12px;">(archived)</span>'}</h3>
          <div class="job-meta"><span>${job.type}</span><span>${job.location}</span><span>${job.applicantCount} applicant${job.applicantCount === 1 ? '' : 's'}</span></div>
        </div>
        <div class="job-row-right" style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" data-job="${job.id}">View Applicants</button>
          <button class="btn btn-secondary btn-sm" data-edit-job="${job.id}">Edit</button>
          <button class="btn btn-secondary btn-sm" data-archive="${job.id}" data-active="${job.isActive}">${job.isActive ? 'Archive' : 'Reopen'}</button>
          <button class="btn btn-secondary btn-sm" data-delete-job="${job.id}" style="color:var(--danger);">Delete</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('button[data-archive]').forEach(btn => {
      btn.addEventListener('click', () => hrToggleJobActive(btn.dataset.archive, btn.dataset.active !== 'true'));
    });
    list.querySelectorAll('button[data-edit-job]').forEach(btn => {
      btn.addEventListener('click', () => hrEditJob(data.jobs.find(j => String(j.id) === btn.dataset.editJob)));
    });
    list.querySelectorAll('button[data-delete-job]').forEach(btn => {
      const job = data.jobs.find(j => String(j.id) === btn.dataset.deleteJob);
      btn.addEventListener('click', () => hrDeleteJob(job.id, job.title));
    });

    list.querySelectorAll('button[data-job]').forEach(btn => {
      btn.addEventListener('click', () => hrLoadApplicants(btn.dataset.job));
    });
  } catch (err) {
    list.innerHTML = `<p style="color:var(--text-lo)">Could not reach the server at ${API_BASE}.</p>`;
  }
}

async function hrLoadApplicants(jobId) {
  HR_CURRENT_JOB_ID = jobId;
  hrShowView('hr-applicants-view');
  document.getElementById('hr-job-title').textContent = 'Loading…';
  document.getElementById('hr-pipeline-bar').innerHTML = '';
  document.getElementById('hr-applicants-list').innerHTML = '<p style="color:var(--text-lo)">Loading applicants…</p>';

  try {
    const res = await fetch(`${API_BASE}/recruiter/jobs/${jobId}/applicants`, { headers: { Authorization: `Bearer ${HR_TOKEN}` } });
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 401) return hrLogout();
      document.getElementById('hr-applicants-list').innerHTML = `<p style="color:var(--danger)">${data.error}</p>`;
      return;
    }

    document.getElementById('hr-job-title').textContent = data.job.title;

    const pipelineOrder = ['applied', 'screening', 'interview', 'technical_interview', 'hr_interview', 'offer'];
    document.getElementById('hr-pipeline-bar').innerHTML = pipelineOrder.map(stage => `
      <div class="pipeline-stage">
        <b>${data.pipeline[stage] || 0}</b>
        <span>${STATUS_LABEL_HR[stage]}</span>
      </div>
    `).join('');

    const list = document.getElementById('hr-applicants-list');
    if (!data.applications.length) {
      list.innerHTML = '<p style="color:var(--text-lo)">No applicants for this role yet.</p>';
      return;
    }

    list.innerHTML = data.applications.map(app => {
      const skillNames = (app.skills || []).map(s => s.name);
      const pillClass = STATUS_PILL_HR[app.status] || 'applied';
      const label = STATUS_LABEL_HR[app.status] || app.status;
      return `
        <div class="job-row applicant-row" data-app="${app.id}">
          <div>
            <h3 class="cand-name">${app.fullName}</h3>
            <div class="cand-email">${app.email}</div>
            <div class="tags">${skillNames.map(s => `<span class="tag">${s}</span>`).join('')}</div>
          </div>
          <div class="job-row-right">
            <span class="pill ${pillClass}">${label}</span>
          </div>
        </div>
      `;
    }).join('');

    list.querySelectorAll('.applicant-row').forEach(row => {
      row.addEventListener('click', () => hrOpenDetail(row.dataset.app));
    });
  } catch (err) {
    document.getElementById('hr-applicants-list').innerHTML = `<p style="color:var(--text-lo)">Could not reach the server.</p>`;
  }
}

async function hrOpenDetail(appId) {
  HR_CURRENT_APP_ID = appId;
  try {
    const res = await fetch(`${API_BASE}/recruiter/applications/${appId}`, { headers: { Authorization: `Bearer ${HR_TOKEN}` } });
    const data = await res.json();
    if (!res.ok) { if (res.status === 401) hrLogout(); return; }

    const app = data.application;
    document.getElementById('hr-detail-name').textContent = app.fullName;
    document.getElementById('hr-detail-meta').innerHTML = `<span>${app.email}</span>${app.phone ? `<span>${app.phone}</span>` : ''}`;
    document.getElementById('hr-detail-job').textContent = `${app.job.title} — ${app.job.location}`;
    document.getElementById('hr-detail-skills').innerHTML = (app.skills || []).map(s => `<span class="tag on">${s.name}</span>`).join('') || '<span style="color:var(--text-lo);font-size:13px;">No skills listed</span>';
    document.getElementById('hr-detail-message').textContent = app.message || 'No message provided.';

    const cvLink = document.getElementById('hr-detail-cv');
    if (app.cvPath) {
      cvLink.href = `${API_BASE.replace('/api', '')}${app.cvPath}`;
      cvLink.style.display = 'inline-flex';
    } else {
      cvLink.style.display = 'none';
    }

    document.getElementById('hr-status-select').value = app.status;

    const interviewsList = document.getElementById('hr-interviews-list');
    interviewsList.innerHTML = (app.interviews || []).length
      ? app.interviews.map(iv => {
          const when = new Date(iv.scheduledAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
          return `
            <div class="note-item">
              <strong>${STATUS_LABEL_HR[iv.type] || iv.type}</strong> — ${when}
              ${iv.meetingLink ? `<br><a href="${iv.meetingLink}" target="_blank" style="color:var(--signal);">${iv.meetingLink}</a>` : ''}
              <div class="note-meta">Status: ${iv.status}${iv.feedback ? ` · Feedback: ${iv.feedback}` : ''} — scheduled by ${iv.recruiter?.fullName || 'Recruiter'}</div>
            </div>
          `;
        }).join('')
      : '<p style="color:var(--text-lo);font-size:13px;">No interviews scheduled yet.</p>';

    document.getElementById('hr-interview-datetime').value = '';
    document.getElementById('hr-interview-link').value = '';

    const messagesList = document.getElementById('hr-messages-list');
    messagesList.innerHTML = 'Loading…';
    fetch(`${API_BASE}/applications/${appId}/messages`, { headers: { Authorization: `Bearer ${HR_TOKEN}` } })
      .then(r => r.json())
      .then(md => {
        messagesList.innerHTML = (md.messages || []).length
          ? md.messages.map(m => `
              <div class="note-item">
                <strong>${m.senderName}</strong> (${m.senderRole})<br>
                ${m.content}
                <div class="note-meta">${new Date(m.createdAt).toLocaleString('en-GB')}</div>
              </div>
            `).join('')
          : '<p style="color:var(--text-lo);font-size:13px;">No messages yet.</p>';
      })
      .catch(() => { messagesList.innerHTML = '<p style="color:var(--text-lo)">Could not load messages.</p>'; });
    document.getElementById('hr-message-input').value = '';

    const notesList = document.getElementById('hr-notes-list');
    notesList.innerHTML = (app.notes || []).length
      ? app.notes.map(n => `
          <div class="note-item">
            ${n.content}
            <div class="note-meta">${n.recruiter?.fullName || 'Recruiter'} — ${new Date(n.createdAt).toLocaleString('en-GB')}</div>
          </div>
        `).join('')
      : '<p style="color:var(--text-lo);font-size:13px;">No notes yet.</p>';

    document.getElementById('hr-detail-modal').classList.add('open');
  } catch (err) {
    alert('Could not load applicant details.');
  }
}

function hrCloseDetail() {
  document.getElementById('hr-detail-modal').classList.remove('open');
  HR_CURRENT_APP_ID = null;
}

async function hrSaveStatus() {
  const status = document.getElementById('hr-status-select').value;
  const btn = document.getElementById('hr-status-save');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  try {
    const res = await fetch(`${API_BASE}/recruiter/applications/${HR_CURRENT_APP_ID}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${HR_TOKEN}` },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) { alert(data.error || 'Could not update status'); return; }

    hrCloseDetail();
    if (HR_CURRENT_JOB_ID) hrLoadApplicants(HR_CURRENT_JOB_ID);
  } catch (err) {
    alert('Could not reach the server.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save';
  }
}

async function hrScheduleInterview() {
  const type = document.getElementById('hr-interview-type').value;
  const datetimeVal = document.getElementById('hr-interview-datetime').value;
  const meetingLink = document.getElementById('hr-interview-link').value.trim();

  if (!datetimeVal) { alert('Pick a date and time for the interview.'); return; }

  const btn = document.getElementById('hr-interview-save');
  btn.disabled = true;
  btn.textContent = 'Scheduling…';

  try {
    const res = await fetch(`${API_BASE}/recruiter/applications/${HR_CURRENT_APP_ID}/interviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${HR_TOKEN}` },
      body: JSON.stringify({ type, scheduledAt: new Date(datetimeVal).toISOString(), meetingLink }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert((data.errors && data.errors[0]?.msg) || data.error || 'Could not schedule interview');
      return;
    }
    hrOpenDetail(HR_CURRENT_APP_ID); // refresh detail (shows new interview + updated status)
    if (HR_CURRENT_JOB_ID) hrLoadApplicants(HR_CURRENT_JOB_ID); // refresh pipeline counts in background
  } catch (err) {
    alert('Could not reach the server.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Schedule interview';
  }
}

async function hrSaveNote() {
  const input = document.getElementById('hr-note-input');
  const content = input.value.trim();
  if (!content) return;

  const btn = document.getElementById('hr-note-save');
  btn.disabled = true;

  try {
    const res = await fetch(`${API_BASE}/recruiter/applications/${HR_CURRENT_APP_ID}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${HR_TOKEN}` },
      body: JSON.stringify({ content }),
    });
    const data = await res.json();
    if (!res.ok) { alert((data.errors && data.errors[0]?.msg) || data.error || 'Could not add note'); return; }

    input.value = '';
    hrOpenDetail(HR_CURRENT_APP_ID); // refresh notes list
  } catch (err) {
    alert('Could not reach the server.');
  } finally {
    btn.disabled = false;
  }
}
