// Backend API base — change this if you deploy the API elsewhere
const API_BASE = 'http://localhost:5000/api';

// ---------- Public Projects & Partners (projects.html) ----------
const PROJECT_STATUS_LABEL = { planning: 'Planning', in_progress: 'In progress', live: 'Live', delivered: 'Delivered' };
const PROJECT_STATUS_CLASS = { planning: 'build', in_progress: 'build', live: 'live', delivered: 'live' };

async function loadPublicProjects() {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;
  try {
    const res = await fetch(`${API_BASE}/projects`);
    const data = await res.json();
    const projects = data.projects || [];

    if (projects.length === 0) {
      grid.innerHTML = '<div class="card"><p style="color:var(--text-lo)">No projects published yet.</p></div>';
      return;
    }

    grid.innerHTML = projects.map(p => `
      <div class="card">
        <span class="status ${PROJECT_STATUS_CLASS[p.status] || 'build'}">${PROJECT_STATUS_LABEL[p.status] || p.status}</span>
        <h3>${p.name}</h3>
        <p>${p.description || ''}</p>
        ${p.client ? `<div class="tags"><span class="tag">${p.client.companyName}</span></div>` : ''}
      </div>
    `).join('');
  } catch (err) {
    grid.innerHTML = `<div class="card"><p style="color:var(--text-lo)">Could not reach the server at ${API_BASE}.</p></div>`;
  }
}

async function loadPartners() {
  const grid = document.getElementById('partners-grid');
  if (!grid) return;
  try {
    const res = await fetch(`${API_BASE}/partners`);
    const data = await res.json();
    const partners = data.partners || [];

    if (partners.length === 0) {
      grid.innerHTML = '<div class="partner-badge">No partners listed yet.</div>';
      return;
    }

    grid.innerHTML = partners.map(p => `<div class="partner-badge">${p.name}</div>`).join('');
  } catch (err) {
    grid.innerHTML = `<div class="partner-badge">Could not reach the server.</div>`;
  }
}

// ---------- Light/Dark theme toggle ----------
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.textContent = theme === 'light' ? '☀️' : '🌙';
}

document.addEventListener('DOMContentLoaded', () => {
  applyTheme(localStorage.getItem('mach2_theme') || 'dark');
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    localStorage.setItem('mach2_theme', next);
    applyTheme(next);
  });
});

// ---------- Mobile nav ----------
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if(toggle && links){
    toggle.addEventListener('click', () => links.classList.toggle('open'));
    links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
  }
});

// ---------- Jobs (fetched live from the backend API) ----------
let CACHED_JOBS = [];

async function renderJobs(filter){
  const list = document.getElementById('job-list');
  if(!list) return;
  list.innerHTML = '<p style="color:var(--text-lo)">Loading open roles…</p>';

  try {
    const url = filter ? `${API_BASE}/jobs?skill=${encodeURIComponent(filter)}` : `${API_BASE}/jobs`;
    const res = await fetch(url);
    const data = await res.json();
    CACHED_JOBS = data.jobs || [];
  } catch (err) {
    list.innerHTML = `<p style="color:var(--text-lo)">Could not reach the server at ${API_BASE}. Make sure the backend is running (npm run dev).</p>`;
    return;
  }

  list.innerHTML = '';

  if(CACHED_JOBS.length === 0){
    list.innerHTML = filter
      ? '<p style="color:var(--text-lo)">No open roles match that skill right now — try a different filter, or apply anyway and we\'ll keep your profile on file.</p>'
      : '<p style="color:var(--text-lo)">No open roles yet. If you\'re the developer: make sure you ran <code>npm run db:seed</code> (or the jobs seeder specifically) on the backend.</p>';
    return;
  }

  CACHED_JOBS.forEach(job => {
    const row = document.createElement('div');
    row.className = 'job-row';
    const skillNames = (job.skills || []).map(s => s.name);
    row.innerHTML = `
      <div>
        <h3>${job.title}</h3>
        <div class="job-meta"><span>${job.type}</span><span>${job.location}</span></div>
        <div class="tags">${skillNames.map(s => `<span class="tag">${s}</span>`).join('')}</div>
      </div>
      <div class="job-row-right">
        <button class="btn btn-secondary btn-sm" data-job="${job.id}">View & Apply</button>
      </div>
    `;
    row.querySelector('button').addEventListener('click', () => openJobModal(job.id));
    list.appendChild(row);
  });
}

function openJobModal(id){
  const job = CACHED_JOBS.find(j => j.id === id);
  if(!job) return;
  const skillNames = (job.skills || []).map(s => s.name);
  document.getElementById('modal-title').textContent = job.title;
  document.getElementById('modal-meta').innerHTML = `<span>${job.type}</span><span>${job.location}</span>`;
  document.getElementById('modal-desc').textContent = job.description;
  document.getElementById('modal-reqs').innerHTML = '';
  document.getElementById('modal-tags').innerHTML = skillNames.map(s => `<span class="tag on">${s}</span>`).join('');
  document.getElementById('apply-job-id').value = job.id;
  document.getElementById('apply-job-title').value = job.title;
  document.getElementById('job-modal').classList.add('open');
}

function closeJobModal(){
  document.getElementById('job-modal').classList.remove('open');
}

document.addEventListener('DOMContentLoaded', () => {
  renderJobs();
  loadPublicProjects();
  loadPartners();

  // filter chips
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      const skill = chip.dataset.skill;
      renderJobs(skill === 'all' ? null : skill);
    });
  });

  // modal close
  const overlay = document.getElementById('job-modal');
  if(overlay){
    overlay.addEventListener('click', (e) => { if(e.target === overlay) closeJobModal(); });
    document.getElementById('modal-close-btn')?.addEventListener('click', closeJobModal);
  }

  const clientModal = document.getElementById('client-project-modal');
  if (clientModal) {
    clientModal.addEventListener('click', (e) => { if (e.target === clientModal) clientModal.classList.remove('open'); });
    document.getElementById('client-project-close')?.addEventListener('click', () => clientModal.classList.remove('open'));
  }

  // CV file picker
  const dropZone = document.getElementById('file-drop-zone');
  const fileInput = document.getElementById('cv-file-input');
  if (dropZone && fileInput) {
    dropZone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      dropZone.textContent = fileInput.files[0] ? `Selected: ${fileInput.files[0].name}` : 'Click to upload or drag a file here';
    });
  }

  // application form submit — real POST to the backend, with CV file
  const appForm = document.getElementById('apply-form');
  if(appForm){
    appForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = document.getElementById('apply-msg');
      const submitBtn = appForm.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting…';

      const formData = new FormData();
      formData.append('jobId', document.getElementById('apply-job-id').value);
      formData.append('fullName', appForm.querySelector('input[type="text"]').value);
      formData.append('email', appForm.querySelector('input[type="email"]').value);
      formData.append('phone', appForm.querySelector('input[type="tel"]').value);
      formData.append('message', appForm.querySelector('textarea').value);

      const checkedSkills = Array.from(appForm.querySelectorAll('.skill-check input:checked'))
        .map(cb => cb.closest('.skill-check').textContent.trim());
      formData.append('skills', JSON.stringify(checkedSkills));

      const fileInput = appForm.querySelector('#cv-file-input');
      if (fileInput && fileInput.files[0]) {
        formData.append('cv', fileInput.files[0]);
      }

      const token = localStorage.getItem('mach2_token');
      const headers = {};
      if (token && localStorage.getItem('mach2_role') === 'candidate') {
        headers['Authorization'] = `Bearer ${token}`;
      }

      try {
        const res = await fetch(`${API_BASE}/applications`, { method: 'POST', headers, body: formData });
        const data = await res.json();

        if (!res.ok) {
          msg.classList.add('show');
          msg.style.background = 'rgba(255,103,103,0.1)';
          msg.style.borderColor = '#ff6767';
          msg.style.color = '#ff6767';
          msg.textContent = data.error || (data.errors && data.errors[0]?.msg) || 'Something went wrong submitting your application.';
          return;
        }

        msg.classList.add('show');
        msg.style.background = '';
        msg.style.borderColor = '';
        msg.style.color = '';
        msg.textContent = `Application received for "${document.getElementById('apply-job-title').value}". We'll be in touch by email.`;
        appForm.reset();
        setTimeout(() => closeJobModal(), 1800);
      } catch (err) {
        msg.classList.add('show');
        msg.textContent = `Could not reach the server at ${API_BASE}. Make sure the backend is running.`;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Application';
      }
    });
  }

  // ---------- Portal toggle (Candidate / Client) ----------
  const portalButtons = document.querySelectorAll('.portal-toggle button');
  portalButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      portalButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.portal-panel').forEach(p => p.classList.remove('active'));
      document.getElementById(`panel-${btn.dataset.portal}`).classList.add('active');
    });
  });

  // ---------- Real login handlers (calls the Express/MySQL backend) ----------
  document.getElementById('candidate-login-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleLogin('candidate', e.target);
  });

  document.getElementById('client-login-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleLogin('client', e.target);
  });

  // ---------- Real registration handlers ----------
  document.getElementById('candidate-register-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const [fullName, email, phone, password] = form.querySelectorAll('input');
    handleRegister('candidate', form, {
      fullName: fullName.value, email: email.value, phone: phone.value, password: password.value,
    });
  });

  document.getElementById('client-register-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const [companyName, contactName, email, password] = form.querySelectorAll('input');
    handleRegister('client', form, {
      companyName: companyName.value, contactName: contactName.value, email: email.value, password: password.value,
    });
  });

  // ---------- Login/Register card toggles ----------
  const toggles = [
    ['show-candidate-register', 'candidate-login-card', 'candidate-register-card'],
    ['show-candidate-login', 'candidate-register-card', 'candidate-login-card'],
    ['show-client-register', 'client-login-card', 'client-register-card'],
    ['show-client-login', 'client-register-card', 'client-login-card'],
  ];
  toggles.forEach(([linkId, hideId, showId]) => {
    document.getElementById(linkId)?.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById(hideId).style.display = 'none';
      document.getElementById(showId).style.display = '';
    });
  });

  document.querySelectorAll('.logout-link').forEach(link => {
    link.addEventListener('click', () => {
      localStorage.removeItem('mach2_token');
      localStorage.removeItem('mach2_role');
      document.querySelectorAll('.dash').forEach(d => d.classList.remove('active'));
      document.querySelectorAll('.portal-panel').forEach(p => p.classList.remove('active'));
      const first = document.querySelector('.portal-toggle button.active') || document.querySelector('.portal-toggle button');
      document.getElementById(`panel-${first.dataset.portal}`).classList.add('active');
    });
  });

  // Auto-restore session if a token is already saved (e.g. returning to the page)
  restoreSession();
});

async function handleLogin(role, formEl) {
  const email = formEl.querySelector('input[type="email"]').value;
  const password = formEl.querySelector('input[type="password"]').value;
  const errorBox = formEl.parentElement.querySelector('.auth-error');

  try {
    const res = await fetch(`${API_BASE}/auth/${role}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      showAuthError(formEl, data.error || (data.errors && data.errors[0]?.msg) || 'Login failed');
      return;
    }

    localStorage.setItem('mach2_token', data.token);
    localStorage.setItem('mach2_role', role);

    document.querySelectorAll('.portal-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.dash').forEach(d => d.classList.remove('active'));
    document.getElementById(`dash-${role}`).classList.add('active');

    if (role === 'candidate') { loadCandidateApplications(data.token); candLoadNotifications(); }
    if (role === 'client') loadClientProjects(data.token);
  } catch (err) {
    showAuthError(formEl, 'Could not reach the server. Is the backend running on ' + API_BASE + '?');
  }
}

async function handleRegister(role, formEl, payload) {
  try {
    const res = await fetch(`${API_BASE}/auth/${role}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!res.ok) {
      showAuthError(formEl, data.error || (data.errors && data.errors[0]?.msg) || 'Registration failed');
      return;
    }

    // Registration succeeded — log the person straight in, no need to re-enter credentials
    localStorage.setItem('mach2_token', data.token);
    localStorage.setItem('mach2_role', role);

    document.querySelectorAll('.portal-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.dash').forEach(d => d.classList.remove('active'));
    document.getElementById(`dash-${role}`).classList.add('active');

    if (role === 'candidate') { loadCandidateApplications(data.token); candLoadNotifications(); }
    if (role === 'client') loadClientProjects(data.token);
  } catch (err) {
    showAuthError(formEl, 'Could not reach the server. Is the backend running on ' + API_BASE + '?');
  }
}

const STATUS_LABELS = {
  applied: 'Applied', screening: 'Screening', interview: 'Interview',
  technical_interview: 'Technical Interview', hr_interview: 'HR Interview',
  offer: 'Offer', accepted: 'Accepted', rejected: 'Rejected', withdrawn: 'Withdrawn',
};
const STATUS_PILL_CLASS = {
  applied: 'applied', screening: 'review', interview: 'interview',
  technical_interview: 'interview', hr_interview: 'interview',
  offer: 'offer', accepted: 'done', rejected: 'rejected', withdrawn: 'done',
};

function openClientProjectDetail(project) {
  document.getElementById('client-project-name').textContent = project.name;
  const statusEl = document.getElementById('client-project-status');
  const statusClass = PROJECT_STATUS_CLASS[project.status] || 'build';
  statusEl.className = `status ${statusClass}`;
  statusEl.textContent = PROJECT_STATUS_LABEL[project.status] || project.status;
  document.getElementById('client-project-desc').textContent = project.description || 'No description on file yet.';
  const created = new Date(project.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const updated = new Date(project.updatedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  document.getElementById('client-project-dates').innerHTML = `<span>Started ${created}</span><span>Last update ${updated}</span>`;
  document.getElementById('client-project-modal').classList.add('open');
}

async function loadClientProjects(token) {
  const tbody = document.getElementById('client-projects-body');
  const statsBar = document.getElementById('client-stats-bar');
  if (!tbody) return;

  try {
    const res = await fetch(`${API_BASE}/projects/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();

    if (!res.ok) {
      tbody.innerHTML = `<tr><td colspan="3" style="color:var(--danger)">${data.error || 'Could not load projects'}</td></tr>`;
      if (statsBar) statsBar.innerHTML = '';
      return;
    }

    if (!data.projects || data.projects.length === 0) {
      tbody.innerHTML = `<tr><td colspan="3" style="color:var(--text-lo)">No projects on file yet — your Mach2 contact will add them here once work begins.</td></tr>`;
      if (statsBar) statsBar.innerHTML = '';
      return;
    }

    if (statsBar) {
      const counts = { total: data.projects.length, in_progress: 0, live: 0, delivered: 0 };
      data.projects.forEach(p => {
        if (p.status === 'in_progress') counts.in_progress++;
        if (p.status === 'live') counts.live++;
        if (p.status === 'delivered') counts.delivered++;
      });
      statsBar.innerHTML = `
        <div class="pipeline-stage"><b>${counts.total}</b><span>Total Projects</span></div>
        <div class="pipeline-stage"><b>${counts.in_progress}</b><span>In Progress</span></div>
        <div class="pipeline-stage"><b>${counts.live}</b><span>Live</span></div>
        <div class="pipeline-stage"><b>${counts.delivered}</b><span>Delivered</span></div>
      `;
    }

    tbody.innerHTML = data.projects.map(p => {
      const date = new Date(p.updatedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      const pillClass = PROJECT_STATUS_CLASS[p.status] === 'live' ? 'progress' : (p.status === 'delivered' ? 'done' : 'progress');
      const label = PROJECT_STATUS_LABEL[p.status] || p.status;
      return `<tr style="cursor:pointer;" data-project-id="${p.id}"><td>${p.name}</td><td>${date}</td><td><span class="pill ${pillClass}">${label}</span></td></tr>`;
    }).join('');

    tbody.querySelectorAll('tr[data-project-id]').forEach(row => {
      const project = data.projects.find(p => String(p.id) === row.dataset.projectId);
      row.addEventListener('click', () => openClientProjectDetail(project));
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="3" style="color:var(--text-lo)">Could not reach the server.</td></tr>`;
  }
}

// ---------- Candidate messaging ----------
let CAND_CURRENT_APP_ID = null;

async function candOpenMessages(appId, jobTitle) {
  CAND_CURRENT_APP_ID = appId;
  document.getElementById('cand-message-job-title').textContent = `Messages — ${jobTitle}`;
  const token = localStorage.getItem('mach2_token');
  const list = document.getElementById('cand-messages-list');
  list.innerHTML = 'Loading…';

  try {
    const res = await fetch(`${API_BASE}/applications/${appId}/messages`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    if (!res.ok) { list.innerHTML = `<p style="color:var(--danger)">${data.error}</p>`; }
    else {
      list.innerHTML = data.messages.length
        ? data.messages.map(m => `
            <div class="note-item">
              <strong>${m.senderName}</strong> (${m.senderRole === 'candidate' ? 'you' : 'recruiter'})<br>
              ${m.content}
              <div class="note-meta">${new Date(m.createdAt).toLocaleString('en-GB')}</div>
            </div>
          `).join('')
        : '<p style="color:var(--text-lo);font-size:13px;">No messages yet — say hello!</p>';
    }
  } catch (err) {
    list.innerHTML = `<p style="color:var(--text-lo)">Could not reach the server.</p>`;
  }

  document.getElementById('cand-message-modal').classList.add('open');
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('cand-message-close')?.addEventListener('click', () => {
    document.getElementById('cand-message-modal').classList.remove('open');
  });
  document.getElementById('cand-message-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'cand-message-modal') document.getElementById('cand-message-modal').classList.remove('open');
  });
  document.getElementById('cand-message-send')?.addEventListener('click', async () => {
    const input = document.getElementById('cand-message-input');
    const content = input.value.trim();
    if (!content || !CAND_CURRENT_APP_ID) return;
    const token = localStorage.getItem('mach2_token');
    try {
      const res = await fetch(`${API_BASE}/applications/${CAND_CURRENT_APP_ID}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (res.ok) {
        input.value = '';
        candOpenMessages(CAND_CURRENT_APP_ID, document.getElementById('cand-message-job-title').textContent.replace('Messages — ', ''));
      } else {
        alert(data.error || (data.errors && data.errors[0]?.msg) || 'Could not send message');
      }
    } catch (err) {
      alert('Could not reach the server.');
    }
  });

  // ---------- Candidate notifications ----------
  document.getElementById('cand-notif-toggle')?.addEventListener('click', async () => {
    const panel = document.getElementById('cand-notif-panel');
    if (panel.style.display === 'none') {
      await candLoadNotifications();
      panel.style.display = '';
    } else {
      panel.style.display = 'none';
    }
  });
});

async function candLoadNotifications() {
  const token = localStorage.getItem('mach2_token');
  const panel = document.getElementById('cand-notif-panel');
  panel.innerHTML = 'Loading…';
  try {
    const res = await fetch(`${API_BASE}/notifications/me`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    if (!res.ok) { panel.innerHTML = `<p style="color:var(--danger)">${data.error}</p>`; return; }

    const unread = data.notifications.filter(n => !n.isRead).length;
    document.getElementById('cand-notif-count').textContent = unread ? `(${unread})` : '';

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

async function loadCandidateApplications(token) {
  const tbody = document.getElementById('candidate-applications-body');
  if (!tbody) return;

  try {
    const res = await fetch(`${API_BASE}/applications/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();

    if (!res.ok) {
      tbody.innerHTML = `<tr><td colspan="5" style="color:var(--danger)">${data.error || 'Could not load applications'}</td></tr>`;
      return;
    }

    if (!data.applications || data.applications.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="color:var(--text-lo)">You haven't applied to any roles yet — browse open positions above.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.applications.map(app => {
      const date = new Date(app.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      const pillClass = STATUS_PILL_CLASS[app.status] || 'applied';
      const label = STATUS_LABELS[app.status] || app.status;
      const upcoming = (app.interviews || [])[0];
      const interviewCell = upcoming
        ? `${new Date(upcoming.scheduledAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}${upcoming.meetingLink ? ` — <a href="${upcoming.meetingLink}" target="_blank" style="color:var(--signal);">Join link</a>` : ''}`
        : '<span style="color:var(--text-lo);">—</span>';
      return `<tr><td>${app.job?.title || '—'}</td><td>${date}</td><td><span class="pill ${pillClass}">${label}</span></td><td>${interviewCell}</td><td><button class="btn btn-secondary btn-sm" onclick="candOpenMessages(${app.id}, '${(app.job?.title || '').replace(/'/g, "\\'")}')">Message</button></td></tr>`;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--text-lo)">Could not reach the server.</td></tr>`;
  }
}

function showAuthError(formEl, message) {
  let box = formEl.querySelector('.auth-error');
  if (!box) {
    box = document.createElement('div');
    box.className = 'auth-error';
    box.style.cssText = 'margin-top:14px;padding:10px 14px;border-radius:8px;background:rgba(255,103,103,0.1);border:1px solid #ff6767;color:#ff6767;font-size:13.5px;';
    formEl.appendChild(box);
  }
  box.textContent = message;
}

function restoreSession() {
  const token = localStorage.getItem('mach2_token');
  const role = localStorage.getItem('mach2_role');
  if (token && role && document.getElementById(`dash-${role}`)) {
    document.querySelectorAll('.portal-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.dash').forEach(d => d.classList.remove('active'));
    document.getElementById(`dash-${role}`).classList.add('active');
    if (role === 'candidate') { loadCandidateApplications(token); candLoadNotifications(); }
    if (role === 'client') loadClientProjects(token);
  }
}
