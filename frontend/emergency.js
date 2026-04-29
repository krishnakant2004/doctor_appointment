// Emergency booking specific JavaScript
// Check if API_BASE_URL is already defined in app.js
if (typeof API_BASE_URL === 'undefined') {
    var API_BASE_URL = 'http://localhost:3000/api';
}

// Emergency-specific time slot variable (separate from app.js)
let emergencySelectedTimeSlot = null;

// Find emergency doctors
async function findEmergencyDoctors() {
    const reason = document.getElementById('emergencyReason').value;
    const symptoms = document.getElementById('symptoms').value;
    const specialty = document.getElementById('specialty').value;

    if (!reason || !symptoms) {
        alert('⚠️ Please select emergency reason and describe symptoms!');
        return;
    }

    // Store emergency details for later use
    sessionStorage.setItem('emergencyReason', reason);
    sessionStorage.setItem('emergencySymptoms', symptoms);

    const patientId = localStorage.getItem('patientId');
    if (!patientId) {
        alert('Please save your patient information from the dashboard first!');
        window.location.href = 'index.html';
        return;
    }

    // For emergency, prioritize nearest doctors
    try {
        const response = await fetch(`${API_BASE_URL}/doctors/nearest?patient_id=${patientId}&specialty=${specialty}`);
        const data = await response.json();

        if (data.success) {
            displayEmergencyDoctors(data.doctors);
            document.getElementById('resultCount').textContent = `(${data.doctors.length} doctors found)`;
        } else {
            document.getElementById('doctorsList').innerHTML = '<p class="error-message">' + data.message + '</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('doctorsList').innerHTML = '<p class="error-message">Failed to fetch doctors</p>';
    }
}

// Display emergency doctors
function displayEmergencyDoctors(doctors) {
    const container = document.getElementById('doctorsList');

    if (doctors.length === 0) {
        container.innerHTML = '<p class="info-message">No doctors available at this moment. Please call emergency services (911) if critical.</p>';
        return;
    }

    container.innerHTML = doctors.map(doctor => `
        <div class="doctor-card">
            <div class="doctor-header">
                <div>
                    <h3>Dr. ${doctor.name}</h3>
                    <p class="specialty">${doctor.specialty}</p>
                </div>
                <div class="doctor-rating">⭐ 4.5</div>
            </div>
            <div class="doctor-details">
                <p>📧 ${doctor.email}</p>
                <p>📍 ${doctor.location}</p>
                ${doctor.distance ? `<p><strong>Distance: ${doctor.distance.toFixed(1)} km</strong></p>` : ''}
            </div>
            <button class="btn btn-danger" onclick="openEmergencyBookingModal(${doctor.id}, '${doctor.name}', '${doctor.specialty}')">
                🚨 Book Emergency Appointment
            </button>
        </div>
    `).join('');
}

// Open emergency booking modal
function openEmergencyBookingModal(doctorId, doctorName, specialty) {
    const reason = sessionStorage.getItem('emergencyReason');
    const symptoms = sessionStorage.getItem('emergencySymptoms');

    document.getElementById('selectedDoctorId').value = doctorId;
    document.getElementById('selectedDoctorInfo').innerHTML = `
        <h3>Dr. ${doctorName}</h3>
        <p class="specialty">${specialty}</p>
    `;

    // Display emergency summary
    const reasonText = document.querySelector(`#emergencyReason option[value="${reason}"]`).textContent;
    document.getElementById('summaryReason').textContent = reasonText;
    document.getElementById('summarySymptoms').textContent = symptoms;

    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('appointmentDate').setAttribute('min', today);
    document.getElementById('appointmentDate').value = today;

    // Load slots for today
    loadEmergencySlots();

    document.getElementById('bookingModal').style.display = 'block';
}

// Close emergency booking modal
function closeEmergencyBookingModal() {
    document.getElementById('bookingModal').style.display = 'none';
    emergencySelectedTimeSlot = null;
}

// Load emergency slots
async function loadEmergencySlots() {
    const doctorId = document.getElementById('selectedDoctorId').value;
    const date = document.getElementById('appointmentDate').value;

    if (!date) return;

    try {
        const response = await fetch(`${API_BASE_URL}/doctors/${doctorId}/slots?date=${date}`);
        const data = await response.json();

        if (data.success) {
            displayTimeSlots(data.availableSlots);
        } else {
            document.getElementById('timeSlots').innerHTML = '<p class="error-message">' + data.message + '</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('timeSlots').innerHTML = '<p class="error-message">Failed to load time slots</p>';
    }
}

// Display time slots
function displayTimeSlots(slots) {
    const container = document.getElementById('timeSlots');

    if (slots.length === 0) {
        container.innerHTML = '<p class="info-message">No available slots for this date. Trying next available date...</p>';
        return;
    }

    container.innerHTML = `<div class="time-slots-grid">${slots.map(slot => `
        <div class="time-slot" onclick="selectTimeSlot('${slot}')">
            ${slot}
        </div>
    `).join('')}</div>`;
}

// Select time slot
function selectTimeSlot(slot) {
    document.querySelectorAll('.time-slot').forEach(el => {
        el.classList.remove('selected');
    });

    event.target.classList.add('selected');
    emergencySelectedTimeSlot = slot;
}

// Confirm emergency booking
async function confirmEmergencyBooking() {
    const patientId = localStorage.getItem('patientId');
    const doctorId = document.getElementById('selectedDoctorId').value;
    const date = document.getElementById('appointmentDate').value;
    const notes = document.getElementById('notes').value;
    const reason = sessionStorage.getItem('emergencyReason');
    const symptoms = sessionStorage.getItem('emergencySymptoms');

    if (!date || !emergencySelectedTimeSlot) {
        alert('⚠️ Please select a date and time slot!');
        return;
    }

    const bookingData = {
        patient_id: parseInt(patientId),
        doctor_id: parseInt(doctorId),
        appointment_date: date,
        time_slot: emergencySelectedTimeSlot,
        type: 'emergency',
        reason: reason,
        symptoms: symptoms,
        notes: notes
    };

    try {
        const response = await fetch(`${API_BASE_URL}/appointments/book`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bookingData)
        });

        const data = await response.json();

        if (data.success) {
            alert('✅ Emergency appointment booked successfully! Priority queue position assigned.');
            sessionStorage.removeItem('emergencyReason');
            sessionStorage.removeItem('emergencySymptoms');
            closeEmergencyBookingModal();
            window.location.href = 'my-appointments.html';
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to book emergency appointment');
    }
}

// Close modal on outside click
window.onclick = function(event) {
    const modal = document.getElementById('bookingModal');
    if (event.target == modal) {
        closeEmergencyBookingModal();
    }
}
