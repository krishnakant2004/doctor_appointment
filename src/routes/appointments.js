const express = require('express');
const router = express.Router();
const pool = require('../config/db');


router.post('/book', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { patient_id, doctor_id, appointment_date, time_slot, type, notes, reason, symptoms } = req.body;
    
    // Validate required fields
    if (!patient_id || !doctor_id || !appointment_date || !time_slot || !type) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing required fields: patient_id, doctor_id, appointment_date, time_slot, type' 
      });
    }
    
    // Validate type
    if (!['normal', 'emergency'].includes(type)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Type must be either "normal" or "emergency"' 
      });
    }
    
    await client.query('BEGIN');
    
    // Check if slot is already booked (for normal appointments)
    if (type === 'normal') {
      const slotCheck = await client.query(
        "SELECT id FROM appointments WHERE doctor_id = $1 AND appointment_date = $2 AND time_slot = $3 AND status != 'cancelled'",
        [doctor_id, appointment_date, time_slot]
      );
      
      if (slotCheck.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({ 
          success: false, 
          message: 'This time slot is already booked' 
        });
      }
    }
    
    // Create appointment
    const appointmentResult = await client.query(
      'INSERT INTO appointments (patient_id, doctor_id, appointment_date, time_slot, type, notes, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [patient_id, doctor_id, appointment_date, time_slot, type, notes || null, 'confirmed']
    );
    
    const appointment = appointmentResult.rows[0];
    
    // If emergency, add to emergency queue with priority-based rescheduling
    if (type === 'emergency') {
      // Priority mapping based on emergency reasons
      const emergencyPriorities = {
        chest_pain: 10,
        unconscious: 10,
        breathing_issue: 9,
        heavy_bleeding: 8,
        fracture: 8,
        high_fever: 6,
        vomiting: 5,
        headache: 3,
        mild_fever: 2
      };

      const priority = emergencyPriorities[reason] || 5;

      // Store symptoms in appointment notes
      const fullNotes = `[EMERGENCY] Reason: ${reason.replace(/_/g, ' ').toUpperCase()}\nSymptoms: ${symptoms}${notes ? '\nAdditional Notes: ' + notes : ''}`;
      
      await client.query(
        'UPDATE appointments SET notes = $1 WHERE id = $2',
        [fullNotes, appointment.id]
      );

      // Add to emergency queue
      await client.query(
        'INSERT INTO emergency_queue (patient_id, doctor_id, appointment_id, priority, status) VALUES ($1, $2, $3, $4, $5)',
        [patient_id, doctor_id, appointment.id, priority, 'assigned']
      );

      // RESCHEDULE LOGIC: Push lower priority appointments if needed
      // Get all appointments for this doctor on the same date
      const existingAppts = await client.query(
        `SELECT a.id, a.time_slot, a.type, eq.priority 
         FROM appointments a
         LEFT JOIN emergency_queue eq ON a.id = eq.appointment_id
         WHERE a.doctor_id = $1 
           AND a.appointment_date = $2 
           AND a.status = 'confirmed'
           AND a.id != $3
         ORDER BY a.time_slot ASC`,
        [doctor_id, appointment_date, appointment.id]
      );

      // Check if we need to reschedule (if slot was taken by normal or lower priority emergency)
      const conflictingAppt = existingAppts.rows.find(apt => apt.time_slot === time_slot);
      
      if (conflictingAppt) {
        const conflictPriority = conflictingAppt.priority || 0; // normal appointments have no priority
        
        if (priority > conflictPriority) {
          // Current emergency has higher priority - reschedule the conflicting appointment
          // Find next available slot
          const doctorSlotsRes = await client.query(
            'SELECT available_slots FROM users WHERE id = $1',
            [doctor_id]
          );
          
          const appointmentDate = new Date(appointment_date);
          const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
          const dayName = daysOfWeek[appointmentDate.getDay()];
          const availableSlots = doctorSlotsRes.rows[0].available_slots[dayName] || [];
          
          // Find next free slot
          const bookedSlots = existingAppts.rows.map(a => a.time_slot);
          const nextSlot = availableSlots.find(slot => !bookedSlots.includes(slot) && slot > time_slot);
          
          if (nextSlot) {
            // Reschedule conflicting appointment
            await client.query(
              'UPDATE appointments SET time_slot = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
              [nextSlot, conflictingAppt.id]
            );
            
            console.log(`Rescheduled appointment ${conflictingAppt.id} from ${time_slot} to ${nextSlot} due to higher priority emergency`);
          }
        }
      }
    }
    
    await client.query('COMMIT');
    
    // Get patient and doctor details
    const detailsResult = await pool.query(
      `SELECT 
        a.*, 
        p.name as patient_name, 
        p.email as patient_email,
        d.name as doctor_name, 
        d.specialty as doctor_specialty
      FROM appointments a
      JOIN users p ON a.patient_id = p.id
      JOIN users d ON a.doctor_id = d.id
      WHERE a.id = $1`,
      [appointment.id]
    );
    
    res.status(201).json({
      success: true,
      message: `${type === 'emergency' ? 'Emergency' : 'Normal'} appointment booked successfully`,
      appointment: detailsResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error booking appointment:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error booking appointment',
      error: error.message 
    });
  } finally {
    client.release();
  }
});

// Get all appointments (with optional filters)
router.get('/', async (req, res) => {
  try {
    const { patient_id, doctor_id, date, type, status } = req.query;
    
    let query = `
      SELECT 
        a.*, 
        p.name as patient_name, 
        p.email as patient_email, 
        p.phone as patient_phone,
        d.name as doctor_name, 
        d.specialty as doctor_specialty,
        d.location as doctor_location
      FROM appointments a
      JOIN users p ON a.patient_id = p.id
      JOIN users d ON a.doctor_id = d.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (patient_id) {
      params.push(patient_id);
      query += ` AND a.patient_id = $${params.length}`;
    }
    
    if (doctor_id) {
      params.push(doctor_id);
      query += ` AND a.doctor_id = $${params.length}`;
    }
    
    if (date) {
      params.push(date);
      query += ` AND a.appointment_date = $${params.length}`;
    }
    
    if (type) {
      params.push(type);
      query += ` AND a.type = $${params.length}`;
    }
    
    if (status) {
      params.push(status);
      query += ` AND a.status = $${params.length}`;
    }
    
    query += ' ORDER BY a.appointment_date DESC, a.time_slot DESC';
    
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      count: result.rows.length,
      appointments: result.rows
    });
  } catch (error) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching appointments',
      error: error.message 
    });
  }
});

// Get appointment by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `SELECT 
        a.*, 
        p.name as patient_name, 
        p.email as patient_email, 
        p.phone as patient_phone,
        d.name as doctor_name, 
        d.specialty as doctor_specialty,
        d.location as doctor_location
      FROM appointments a
      JOIN users p ON a.patient_id = p.id
      JOIN users d ON a.doctor_id = d.id
      WHERE a.id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Appointment not found' 
      });
    }
    
    res.json({
      success: true,
      appointment: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching appointment:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching appointment',
      error: error.message 
    });
  }
});

// Reschedule an appointment
router.put('/:id/reschedule', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;
    const { appointment_date, time_slot } = req.body;
    
    if (!appointment_date || !time_slot) {
      return res.status(400).json({ 
        success: false, 
        message: 'Both appointment_date and time_slot are required' 
      });
    }
    
    await client.query('BEGIN');
    
    // Get current appointment
    const currentResult = await client.query(
      'SELECT * FROM appointments WHERE id = $1',
      [id]
    );
    
    if (currentResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ 
        success: false, 
        message: 'Appointment not found' 
      });
    }
    
    const appointment = currentResult.rows[0];
    
    // Check if appointment is already cancelled
    if (appointment.status === 'cancelled') {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot reschedule a cancelled appointment' 
      });
    }
    
    // Check if new slot is available (for normal appointments)
    if (appointment.type === 'normal') {
      const slotCheck = await client.query(
        "SELECT id FROM appointments WHERE doctor_id = $1 AND appointment_date = $2 AND time_slot = $3 AND status != 'cancelled' AND id != $4",
        [appointment.doctor_id, appointment_date, time_slot, id]
      );
      
      if (slotCheck.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({ 
          success: false, 
          message: 'The new time slot is already booked' 
        });
      }
    }
    
    // Update appointment
    const updateResult = await client.query(
      'UPDATE appointments SET appointment_date = $1, time_slot = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *',
      [appointment_date, time_slot, id]
    );
    
    await client.query('COMMIT');
    
    // Get updated appointment with details
    const detailsResult = await pool.query(
      `SELECT 
        a.*, 
        p.name as patient_name, 
        p.email as patient_email,
        d.name as doctor_name, 
        d.specialty as doctor_specialty
      FROM appointments a
      JOIN users p ON a.patient_id = p.id
      JOIN users d ON a.doctor_id = d.id
      WHERE a.id = $1`,
      [id]
    );
    
    res.json({
      success: true,
      message: 'Appointment rescheduled successfully',
      appointment: detailsResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error rescheduling appointment:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error rescheduling appointment',
      error: error.message 
    });
  } finally {
    client.release();
  }
});

// Cancel an appointment
router.delete('/:id/cancel', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;
    
    await client.query('BEGIN');
    
    // Check if appointment exists
    const checkResult = await client.query(
      'SELECT * FROM appointments WHERE id = $1',
      [id]
    );
    
    if (checkResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ 
        success: false, 
        message: 'Appointment not found' 
      });
    }
    
    const appointment = checkResult.rows[0];
    
    if (appointment.status === 'cancelled') {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        success: false, 
        message: 'Appointment is already cancelled' 
      });
    }
    
    // Update appointment status
    await client.query(
      "UPDATE appointments SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = $1",
      [id]
    );
    
    // If it was an emergency, update queue status
    if (appointment.type === 'emergency') {
      await client.query(
        "UPDATE emergency_queue SET status = 'completed' WHERE appointment_id = $1",
        [id]
      );
    }
    
    await client.query('COMMIT');
    
    res.json({
      success: true,
      message: 'Appointment cancelled successfully'
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error cancelling appointment:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error cancelling appointment',
      error: error.message 
    });
  } finally {
    client.release();
  }
});

module.exports = router;
