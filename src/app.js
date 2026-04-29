const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const doctorsRoutes = require('./routes/doctors');
const appointmentsRoutes = require('./routes/appointments');
const emergencyRoutes = require('./routes/emergency');
const patientsRoutes = require('./routes/patients');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from frontend folder
app.use(express.static(path.join(__dirname, '../frontend')));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/doctors', doctorsRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/patients', patientsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Healthcare Appointment API is running',
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Healthcare Appointment Scheduling System API',
    version: '1.0.0',
    endpoints: {
      doctors: {
        search: 'GET /api/doctors/search?specialty=&location=',
        nearest: 'GET /api/doctors/nearest?latitude=&longitude=&specialty=&limit=5',
        getById: 'GET /api/doctors/:id',
        getSlots: 'GET /api/doctors/:id/slots?date=YYYY-MM-DD'
      },
      appointments: {
        book: 'POST /api/appointments/book',
        getAll: 'GET /api/appointments',
        getById: 'GET /api/appointments/:id',
        reschedule: 'PUT /api/appointments/:id/reschedule',
        cancel: 'DELETE /api/appointments/:id/cancel'
      },
      emergency: {
        getQueue: 'GET /api/emergency/queue',
        getPosition: 'GET /api/emergency/position/:patient_id'
      },
      patients: {
        create: 'POST /api/patients',
        getAll: 'GET /api/patients',
        getById: 'GET /api/patients/:id'
      }
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'Endpoint not found' 
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

module.exports = app;
