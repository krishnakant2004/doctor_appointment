const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Search doctors by specialty and/or location
router.get('/search', async (req, res) => {
  try {
    const { specialty, location } = req.query;
    
    let query = "SELECT id, name, email, phone, specialty, location, latitude, longitude FROM users WHERE role = 'doctor'";
    const params = [];
    
    if (specialty) {
      params.push(`%${specialty}%`);
      query += ` AND specialty ILIKE $${params.length}`;
    }
    
    if (location) {
      params.push(`%${location}%`);
      query += ` AND location ILIKE $${params.length}`;
    }
    
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      count: result.rows.length,
      doctors: result.rows
    });
  } catch (error) {
    console.error('Error searching doctors:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error searching doctors',
      error: error.message 
    });
  }
});

// Find nearest doctors by user location (with optional specialty filter)
router.get('/nearest', async (req, res) => {
  try {
    const { latitude, longitude, specialty, limit = 5 } = req.query;
    
    // Validate required parameters
    if (!latitude || !longitude) {
      return res.status(400).json({ 
        success: false, 
        message: 'Both latitude and longitude are required' 
      });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    
    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid latitude or longitude values' 
      });
    }
    
    // Haversine formula to calculate distance in kilometers
    let query = `
      SELECT 
        id, 
        name, 
        email, 
        phone, 
        specialty, 
        location,
        latitude,
        longitude,
        (
          6371 * acos(
            cos(radians($1)) * 
            cos(radians(latitude)) * 
            cos(radians(longitude) - radians($2)) + 
            sin(radians($1)) * 
            sin(radians(latitude))
          )
        ) AS distance_km
      FROM users 
      WHERE role = 'doctor' 
        AND latitude IS NOT NULL 
        AND longitude IS NOT NULL
    `;
    
    const params = [lat, lng];
    
    // Add specialty filter if provided
    if (specialty) {
      params.push(`%${specialty}%`);
      query += ` AND specialty ILIKE $${params.length}`;
    }
    
    query += ` ORDER BY distance_km ASC LIMIT $${params.length + 1}`;
    params.push(parseInt(limit));
    
    const result = await pool.query(query, params);
    
    // Format distance to 2 decimal places
    const doctors = result.rows.map(doc => ({
      ...doc,
      distance_km: parseFloat(doc.distance_km).toFixed(2),
      distance_miles: (parseFloat(doc.distance_km) * 0.621371).toFixed(2)
    }));
    
    res.json({
      success: true,
      userLocation: {
        latitude: lat,
        longitude: lng
      },
      count: doctors.length,
      doctors: doctors
    });
  } catch (error) {
    console.error('Error finding nearest doctors:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error finding nearest doctors',
      error: error.message 
    });
  }
});

// Get doctor by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      "SELECT id, name, email, phone, specialty, location, latitude, longitude, available_slots FROM users WHERE id = $1 AND role = 'doctor'",
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Doctor not found' 
      });
    }
    
    res.json({
      success: true,
      doctor: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching doctor:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching doctor',
      error: error.message 
    });
  }
});

// Get available slots for a doctor on a specific date
router.get('/:id/slots', async (req, res) => {
  try {
    const { id } = req.params;
    const { date } = req.query; // Format: YYYY-MM-DD
    
    if (!date) {
      return res.status(400).json({ 
        success: false, 
        message: 'Date is required (format: YYYY-MM-DD)' 
      });
    }
    
    // Get doctor's available slots
    const doctorResult = await pool.query(
      "SELECT available_slots FROM users WHERE id = $1 AND role = 'doctor'",
      [id]
    );
    
    if (doctorResult.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Doctor not found' 
      });
    }
    
    // Get day of week from date
    const appointmentDate = new Date(date);
    const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = daysOfWeek[appointmentDate.getDay()];
    
    const availableSlots = doctorResult.rows[0].available_slots;
    const daySlots = availableSlots[dayName] || [];
    
    // Get already booked slots for this date
    const bookedResult = await pool.query(
      "SELECT time_slot FROM appointments WHERE doctor_id = $1 AND appointment_date = $2 AND status != 'cancelled'",
      [id, date]
    );
    
    const bookedSlots = bookedResult.rows.map(row => row.time_slot);
    
    // Filter out booked slots
    const freeSlots = daySlots.filter(slot => !bookedSlots.includes(slot));
    
    res.json({
      success: true,
      date,
      day: dayName,
      totalSlots: daySlots.length,
      bookedSlots: bookedSlots.length,
      availableSlots: freeSlots
    });
  } catch (error) {
    console.error('Error fetching slots:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching available slots',
      error: error.message 
    });
  }
});

module.exports = router;
