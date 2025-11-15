const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Create a new patient
router.post('/', async (req, res) => {
  try {
    const { name, email, phone, location } = req.body;
    
    if (!name || !email) {
      return res.status(400).json({ 
        success: false, 
        message: 'Name and email are required' 
      });
    }
    
    const result = await pool.query(
      "INSERT INTO users (name, email, phone, role, location) VALUES ($1, $2, $3, 'patient', $4) RETURNING id, name, email, phone, location",
      [name, email, phone || null, location || null]
    );
    
    res.status(201).json({
      success: true,
      message: 'Patient created successfully',
      patient: result.rows[0]
    });
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(409).json({ 
        success: false, 
        message: 'Email already exists' 
      });
    }
    
    console.error('Error creating patient:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error creating patient',
      error: error.message 
    });
  }
});

// Get all patients
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email, phone, location, created_at FROM users WHERE role = 'patient' ORDER BY created_at DESC"
    );
    
    res.json({
      success: true,
      count: result.rows.length,
      patients: result.rows
    });
  } catch (error) {
    console.error('Error fetching patients:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching patients',
      error: error.message 
    });
  }
});

// Get patient by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      "SELECT id, name, email, phone, location, created_at FROM users WHERE id = $1 AND role = 'patient'",
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Patient not found' 
      });
    }
    
    res.json({
      success: true,
      patient: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching patient:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching patient',
      error: error.message 
    });
  }
});

module.exports = router;
