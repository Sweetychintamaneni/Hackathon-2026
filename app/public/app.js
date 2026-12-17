// ---------- MediTrack frontend ----------
const $ = (id) => document.getElementById(id);

const els = {
  tbody: $('patientTableBody'),
  emptyMsg: $('emptyMsg'),
  search: $('searchInput'),
  statusFilter: $('statusFilter'),
  overlay: $('modalOverlay'),
  form: $('patientForm'),
  modalTitle: $('modalTitle'),
  toast: $('toast'),
};

// ---------- Toast ----------
let toastTimer;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2500);
}

// ---------- API helpers ----------
async function api(url, options) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body;
}

// ---------- Stats ----------
async function loadStats() {
  try {
    const s = await api('/api/stats');
    $('statTotal').textContent = s.total;
    $('statCritical').textContent = s.critical;
    $('statStable').textContent = s.stable;
    $('statRecovering').textContent = s.recovering;
  } catch (e) {
    console.error(e);
  }
}

// ---------- Patient list ----------
async function loadPatients() {
  const params = new URLSearchParams();
  if (els.search.value.trim()) params.set('search', els.search.value.trim());
  if (els.statusFilter.value !== 'all') params.set('status', els.statusFilter.value);
  try {
    const patients = await api('/api/patients?' + params.toString());
    renderTable(patients);
    loadStats();
  } catch (e) {
    toast('Failed to load patients');
  }
}

function renderTable(patients) {
  els.tbody.innerHTML = '';
  els.emptyMsg.classList.toggle('hidden', patients.length > 0);
  for (const p of patients) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>#${p.id}</td>
      <td><strong>${escapeHtml(p.name)}</strong></td>
      <td>${p.age ?? '—'}</td>
      <td>${escapeHtml(p.gender)}</td>
      <td>${escapeHtml(p.bloodGroup || '—')}</td>
      <td>${escapeHtml(p.condition)}</td>
      <td><span class="badge ${p.status.toLowerCase()}">${p.status}</span></td>
      <td>
        <button class="icon-btn" title="Edit" data-action="edit" data-id="${p.id}">✏️</button>
        <button class="icon-btn btn-danger" title="Delete" data-action="delete" data-id="${p.id}">🗑️</button>
      </td>`;
    els.tbody.appendChild(tr);
  }
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// ---------- Modal ----------
function openModal(patient) {
  els.modalTitle.textContent = patient ? 'Edit Patient' : 'Add Patient';
  $('patientId').value = patient ? patient.id : '';
  $('fName').value = patient ? patient.name : '';
  $('fAge').value = patient && patient.age != null ? patient.age : '';
  $('fGender').value = patient ? patient.gender : 'Unknown';
  $('fBlood').value = patient ? patient.bloodGroup || '' : '';
  $('fCondition').value = patient ? patient.condition : '';
  $('fStatus').value = patient ? patient.status : 'Stable';
  $('fPhone').value = patient ? patient.phone : '';
  $('fNotes').value = patient ? patient.notes : '';
  els.overlay.classList.remove('hidden');
  $('fName').focus();
}

function closeModal() {
  els.overlay.classList.add('hidden');
  els.form.reset();
}

// ---------- Events ----------
els.form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = $('patientId').value;
  const payload = {
    name: $('fName').value,
    age: $('fAge').value,
    gender: $('fGender').value,
    bloodGroup: $('fBlood').value,
    condition: $('fCondition').value,
    status: $('fStatus').value,
    phone: $('fPhone').value,
    notes: $('fNotes').value,
  };
  try {
    if (id) {
      await api(`/api/patients/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      toast('Patient updated');
    } else {
      await api('/api/patients', { method: 'POST', body: JSON.stringify(payload) });
      toast('Patient added');
    }
    closeModal();
    loadPatients();
  } catch (err) {
    toast(err.message);
  }
});

$('cancelBtn').addEventListener('click', closeModal);
els.overlay.addEventListener('click', (e) => {
  if (e.target === els.overlay) closeModal();
});

$('addPatientBtn').addEventListener('click', () => openModal(null));

els.tbody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = btn.dataset.id;
  if (btn.dataset.action === 'edit') {
    try {
      const patient = await api(`/api/patients/${id}`);
      openModal(patient);
    } catch (err) {
      toast(err.message);
    }
  } else if (btn.dataset.action === 'delete') {
    if (!confirm('Delete this patient record?')) return;
    try {
      await api(`/api/patients/${id}`, { method: 'DELETE' });
      toast('Patient deleted');
      loadPatients();
    } catch (err) {
      toast(err.message);
    }
  }
});

let searchTimer;
els.search.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadPatients, 250);
});
els.statusFilter.addEventListener('change', loadPatients);

// ---------- Init ----------
loadPatients();