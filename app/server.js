const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'patients.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Simple JSON file persistence ----------
function loadData() {
  try {
    if (!fs.existsSync(DATA_FILE)) return { patients: [], nextId: 1 };
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {
    return { patients: [], nextId: 1 };
  }
}

function saveData(data) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ---------- API: Patients ----------
app.get('/api/patients', (req, res) => {
  const data = loadData();
  let patients = data.patients;
  const { search, status } = req.query;
  if (search) {
    const q = String(search).toLowerCase();
    patients = patients.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.condition.toLowerCase().includes(q) ||
      String(p.id).includes(q)
    );
  }
  if (status && status !== 'all') {
    patients = patients.filter(p => p.status === status);
  }
  res.json(patients);
});

app.get('/api/patients/:id', (req, res) => {
  const data = loadData();
  const patient = data.patients.find(p => p.id === Number(req.params.id));
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  res.json(patient);
});

app.post('/api/patients', (req, res) => {
  const data = loadData();
  const b = req.body || {};
  if (!b.name || !b.name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  const patient = {
    id: data.nextId++,
    name: String(b.name).trim(),
    age: Number(b.age) || null,
    gender: b.gender || 'Unknown',
    bloodGroup: b.bloodGroup || '',
    condition: b.condition || 'General checkup',
    status: b.status || 'Stable',
    phone: b.phone || '',
    notes: b.notes || '',
    createdAt: new Date().toISOString()
  };
  data.patients.push(patient);
  saveData(data);
  res.status(201).json(patient);
});

app.put('/api/patients/:id', (req, res) => {
  const data = loadData();
  const idx = data.patients.findIndex(p => p.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Patient not found' });
  const b = req.body || {};
  data.patients[idx] = {
    ...data.patients[idx],
    name: b.name !== undefined ? String(b.name).trim() : data.patients[idx].name,
    age: b.age !== undefined ? Number(b.age) || null : data.patients[idx].age,
    gender: b.gender !== undefined ? b.gender : data.patients[idx].gender,
    bloodGroup: b.bloodGroup !== undefined ? b.bloodGroup : data.patients[idx].bloodGroup,
    condition: b.condition !== undefined ? b.condition : data.patients[idx].condition,
    status: b.status !== undefined ? b.status : data.patients[idx].status,
    phone: b.phone !== undefined ? b.phone : data.patients[idx].phone,
    notes: b.notes !== undefined ? b.notes : data.patients[idx].notes,
    updatedAt: new Date().toISOString()
  };
  saveData(data);
  res.json(data.patients[idx]);
});

app.delete('/api/patients/:id', (req, res) => {
  const data = loadData();
  const before = data.patients.length;
  data.patients = data.patients.filter(p => p.id !== Number(req.params.id));
  if (data.patients.length === before) {
    return res.status(404).json({ error: 'Patient not found' });
  }
  saveData(data);
  res.status(204).end();
});

// ---------- API: Dashboard stats ----------
app.get('/api/stats', (req, res) => {
  const data = loadData();
  const p = data.patients;
  res.json({
    total: p.length,
    critical: p.filter(x => x.status === 'Critical').length,
    stable: p.filter(x => x.status === 'Stable').length,
    recovering: p.filter(x => x.status === 'Recovering').length
  });
});

// ---------- Fallback ----------
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`MediTrack running at http://localhost:${PORT}`);
});