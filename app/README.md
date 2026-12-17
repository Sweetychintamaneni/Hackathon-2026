# MediTrack — Patient Management System

A lightweight full-stack patient management web application built with **Node.js + Express** and a vanilla JS frontend. No database setup required — data is persisted to a local JSON file, making it easy to run and demo.

## Features

- 📋 **Patient registry** — add, view, edit, and delete patient records
- 🔍 **Live search** — filter by name, condition, or ID (debounced)
- 🏷️ **Status filtering** — Critical / Stable / Recovering
- 📊 **Dashboard stats** — live counts of total, critical, stable, recovering patients
- 💾 **Zero-config persistence** — records stored in `data/patients.json`

## Getting Started

```bash
npm install
npm start
```

Then open **http://localhost:3000** in your browser.

## Project Structure

```
app/
├── server.js           # Express API server (REST CRUD + stats)
├── package.json
├── public/
│   ├── index.html      # Single-page UI
│   ├── style.css       # Styling
│   └── app.js          # Frontend logic (fetch API, modal, search)
└── data/
    └── patients.json   # Auto-created on first write
```

## API Endpoints

| Method | Endpoint            | Description                     |
|--------|---------------------|---------------------------------|
| GET    | `/api/patients`     | List patients (`?search=&status=`) |
| GET    | `/api/patients/:id` | Get one patient                 |
| POST   | `/api/patients`     | Create patient                  |
| PUT    | `/api/patients/:id` | Update patient                  |
| DELETE | `/api/patients/:id` | Delete patient                  |
| GET    | `/api/stats`         | Dashboard counts               |