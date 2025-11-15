const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Get emergency queue (sorted by priority)
router.get('/queue', async (req, res) => {
  try {
    const { status } = req.query;
    
    let query = `
      SELECT 
        eq.*, 
        p.name as patient_name, 
        p.email as patient_email,
        p.phone as patient_phone,
        d.name as doctor_name,
        d.specialty as doctor_specialty,
        a.appointment_date,
        a.time_slot
      FROM emergency_queue eq
      JOIN users p ON eq.patient_id = p.id
      LEFT JOIN users d ON eq.doctor_id = d.id
      LEFT JOIN appointments a ON eq.appointment_id = a.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (status) {
      params.push(status);
      query += ` AND eq.status = $${params.length}`;
    }
    
    query += ' ORDER BY eq.priority DESC, eq.created_at ASC';
    
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      count: result.rows.length,
      queue: result.rows
    });
  } catch (error) {
    console.error('Error fetching emergency queue:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching emergency queue',
      error: error.message 
    });
  }
});

// Get queue position for a patient
router.get('/position/:patient_id', async (req, res) => {
  try {
    const { patient_id } = req.params;
    
    // Get all waiting patients ordered by priority
    const queueResult = await pool.query(
      "SELECT patient_id, priority FROM emergency_queue WHERE status = 'waiting' ORDER BY priority DESC, created_at ASC"
    );
    
    // Find position
    const position = queueResult.rows.findIndex(row => row.patient_id == patient_id);
    
    if (position === -1) {
      return res.status(404).json({ 
        success: false, 
        message: 'Patient not found in waiting queue' 
      });
    }
    
    res.json({
      success: true,
      patient_id,
      position: position + 1,
      totalInQueue: queueResult.rows.length,
      priority: queueResult.rows[position].priority
    });
  } catch (error) {
    console.error('Error fetching queue position:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching queue position',
      error: error.message 
    });
  }
});

module.exports = router;
