// API Base URL
const API_BASE_URL = 'http://localhost:3000/api';

// Global variables
let selectedTimeSlot = null;
let selectedRescheduleSlot = null;

// ===========================
// PATIENT MANAGEMENT
// ===========================

// Save patient info to localStorage and create in database
async function savePatientInfo() {
    const name = document.getElementById('patientName').value.trim();
    const email = document.getElementById('patientEmail').value.trim();
    const phone = document.getElementById('patientPhone').value.trim();
    const location = document.getElementById('patientLocation').value.trim();
    const latitude = document.getElementById('patientLat').value.trim();
    const longitude = document.getElementById('patientLng').value.trim();

    if (!name || !email) {
        alert('Name and email are required!');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/patients`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, phone, location })
        });

        const data = await response.json();

        if (data.success) {
            // Save to localStorage
            localStorage.setItem('patientId', data.patient.id);
            localStorage.setItem('patientName', name);
            localStorage.setItem('patientEmail', email);
            localStorage.setItem('patientPhone', phone);
            localStorage.setItem('patientLocation', location);
            localStorage.setItem('patientLat', latitude);
            localStorage.setItem('patientLng', longitude);

            alert('✅ Patient profile saved successfully!');
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to save patient info');
    }
}

// Load patient info from localStorage
function loadPatientInfo() {
    const name = localStorage.getItem('patientName');
    const email = localStorage.getItem('patientEmail');
    const phone = localStorage.getItem('patientPhone');
    const location = localStorage.getItem('patientLocation');
    const latitude = localStorage.getItem('patientLat');
    const longitude = localStorage.getItem('patientLng');

    if (name) document.getElementById('patientName').value = name;
    if (email) document.getElementById('patientEmail').value = email;
    if (phone) document.getElementById('patientPhone').value = phone;
    if (location) document.getElementById('patientLocation').value = location;
    if (latitude) document.getElementById('patientLat').value = latitude;
    if (longitude) document.getElementById('patientLng').value = longitude;
}

// ===========================
// DOCTOR SEARCH
// ===========================

// Search doctors by specialty and location
async function searchDoctors() {
    const specialty = document.getElementById('specialty').value;
    const location = document.getElementById('location').value;

    let url = `${API_BASE_URL}/doctors/search?`;
    if (specialty) url += `specialty=${encodeURIComponent(specialty)}&`;
    if (location) url += `location=${encodeURIComponent(location)}`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.success) {
            displayDoctors(data.doctors);
            document.getElementById('resultCount').textContent = `(${data.count} found)`;
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('doctorsList').innerHTML = '<p class="error-message">Failed to search doctors</p>';
    }
}

// Find nearest doctors
async function findNearestDoctors() {
    const latitude = localStorage.getItem('patientLat');
    const longitude = localStorage.getItem('patientLng');
    const specialty = document.getElementById('specialty').value;

    if (!latitude || !longitude) {
        alert('Please save your location coordinates in your profile first!');
        window.location.href = 'index.html';
        return;
    }

    let url = `${API_BASE_URL}/doctors/nearest?latitude=${latitude}&longitude=${longitude}&limit=5`;
    if (specialty) url += `&specialty=${encodeURIComponent(specialty)}`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.success) {
            displayDoctors(data.doctors, true);
            document.getElementById('resultCount').textContent = `(${data.count} nearest)`;
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('doctorsList').innerHTML = '<p class="error-message">Failed to find nearest doctors</p>';
    }
}

// Display doctors in cards
function displayDoctors(doctors, showDistance = false) {
    const doctorsList = document.getElementById('doctorsList');

    if (doctors.length === 0) {
        doctorsList.innerHTML = '<p class="info-message">No doctors found matching your criteria</p>';
        return;
    }

    doctorsList.innerHTML = doctors.map(doctor => `
        <div class="doctor-card">
            <div class="doctor-header">
                <div>
                    <h3 class="doctor-name">${doctor.name}</h3>
                    <p class="doctor-specialty">🩺 ${doctor.specialty}</p>
                </div>
                ${showDistance ? `<span class="distance-badge">📍 ${doctor.distance_km} km</span>` : ''}
            </div>
            <div class="doctor-details">
                <div class="doctor-detail">📧 ${doctor.email}</div>
                <div class="doctor-detail">📞 ${doctor.phone || 'N/A'}</div>
                <div class="doctor-detail">📍 ${doctor.location}</div>
            </div>
            <button class="btn btn-primary" onclick="openBookingModal(${doctor.id}, '${doctor.name}', '${doctor.specialty}')">
                Book Appointment
            </button>
        </div>
    `).join('');
}

// ===========================
// BOOKING MANAGEMENT
// ===========================

// Open booking modal
function openBookingModal(doctorId, doctorName, specialty) {
    const patientId = localStorage.getItem('patientId');
    if (!patientId) {
        alert('Please save your patient information first!');
        window.location.href = 'index.html';
        return;
    }

    document.getElementById('selectedDoctorId').value = doctorId;
    document.getElementById('selectedDoctorInfo').innerHTML = `
        <h3>${doctorName}</h3>
        <p>${specialty}</p>
    `;
    document.getElementById('bookingModal').classList.add('show');
    
    // Set min date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('appointmentDate').setAttribute('min', today);
}

// Close booking modal
function closeBookingModal() {
    document.getElementById('bookingModal').classList.remove('show');
    document.getElementById('timeSlots').innerHTML = '<p class="info-message">Select a date to see available slots</p>';
    selectedTimeSlot = null;
}

// Load available time slots for selected date
async function loadAvailableSlots() {
    const doctorId = document.getElementById('selectedDoctorId').value;
    const date = document.getElementById('appointmentDate').value;

    if (!date) return;

    try {
        const response = await fetch(`${API_BASE_URL}/doctors/${doctorId}/slots?date=${date}`);
        const data = await response.json();

        if (data.success) {
            displayTimeSlots(data.availableSlots, 'timeSlots');
        } else {
            document.getElementById('timeSlots').innerHTML = '<p class="error-message">' + data.message + '</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('timeSlots').innerHTML = '<p class="error-message">Failed to load time slots</p>';
    }
}

// Display time slots
function displayTimeSlots(slots, containerId) {
    const container = document.getElementById(containerId);

    if (slots.length === 0) {
        container.innerHTML = '<p class="info-message">No available slots for this date</p>';
        return;
    }

    container.innerHTML = `<div class="time-slots-grid">${slots.map(slot => `
        <div class="time-slot" onclick="selectTimeSlot('${slot}', '${containerId}')">
            ${slot}
        </div>
    `).join('')}</div>`;
}

// Select time slot
function selectTimeSlot(slot, containerId) {
    // Remove previous selection
    document.querySelectorAll(`#${containerId} .time-slot`).forEach(el => {
        el.classList.remove('selected');
    });

    // Add selection to clicked slot
    event.target.classList.add('selected');

    if (containerId === 'timeSlots') {
        selectedTimeSlot = slot;
    } else {
        selectedRescheduleSlot = slot;
    }
}

// Confirm booking (normal appointments only)
async function confirmBooking() {
    const patientId = localStorage.getItem('patientId');
    const doctorId = document.getElementById('selectedDoctorId').value;
    const date = document.getElementById('appointmentDate').value;
    const notes = document.getElementById('notes').value;

    if (!date || !selectedTimeSlot) {
        alert('Please select a date and time slot!');
        return;
    }

    const bookingData = {
        patient_id: parseInt(patientId),
        doctor_id: parseInt(doctorId),
        appointment_date: date,
        time_slot: selectedTimeSlot,
        type: 'normal',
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
            alert('✅ Appointment booked successfully!');
            closeBookingModal();
            window.location.href = 'my-appointments.html';
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to book appointment');
    }
}

// ===========================
// APPOINTMENTS MANAGEMENT
// ===========================

// Load recent appointments for dashboard
async function loadRecentAppointments() {
    const patientId = localStorage.getItem('patientId');
    if (!patientId) {
        document.getElementById('recentAppointments').innerHTML = '<p class="info-message">Please save your patient information first</p>';
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/appointments?patient_id=${patientId}`);
        const data = await response.json();

        if (data.success) {
            const recent = data.appointments.slice(0, 3);
            displayRecentAppointments(recent);
            updateStatistics(data.appointments);
        }
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('recentAppointments').innerHTML = '<p class="error-message">Failed to load appointments</p>';
    }
}

// Display recent appointments on dashboard
function displayRecentAppointments(appointments) {
    const container = document.getElementById('recentAppointments');

    if (appointments.length === 0) {
        container.innerHTML = '<p class="info-message">No appointments yet. Book your first appointment!</p>';
        return;
    }

    container.innerHTML = appointments.map(apt => `
        <div class="appointment-card">
            <div class="appointment-header">
                <div>
                    <h4>${apt.doctor_name}</h4>
                    <p>${apt.doctor_specialty}</p>
                </div>
                <span class="status-badge status-${apt.status}">${apt.status}</span>
            </div>
            <div class="appointment-details">
                <div class="appointment-detail">📅 ${apt.appointment_date}</div>
                <div class="appointment-detail">⏰ ${apt.time_slot}</div>
                <div class="appointment-detail">
                    <span class="type-badge type-${apt.type}">${apt.type}</span>
                </div>
            </div>
        </div>
    `).join('');
}

// Update dashboard statistics
function updateStatistics(appointments) {
    const total = appointments.length;
    const upcoming = appointments.filter(apt => 
        apt.status === 'confirmed' && new Date(apt.appointment_date) >= new Date()
    ).length;
    const completed = appointments.filter(apt => apt.status === 'completed').length;

    document.getElementById('totalAppointments').textContent = total;
    document.getElementById('upcomingCount').textContent = upcoming;
    document.getElementById('completedCount').textContent = completed;
}

// Load all appointments for my-appointments page
async function loadMyAppointments(filter = 'all') {
    const patientId = localStorage.getItem('patientId');
    if (!patientId) {
        document.getElementById('appointmentsList').innerHTML = '<p class="info-message">Please save your patient information first</p>';
        return;
    }

    let url = `${API_BASE_URL}/appointments?patient_id=${patientId}`;
    if (filter !== 'all') {
        url += `&status=${filter}`;
    }

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.success) {
            displayAllAppointments(data.appointments);
        }
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('appointmentsList').innerHTML = '<p class="error-message">Failed to load appointments</p>';
    }
}

// Display all appointments with actions
function displayAllAppointments(appointments) {
    const container = document.getElementById('appointmentsList');

    if (appointments.length === 0) {
        container.innerHTML = '<div class="card"><p class="info-message">No appointments found</p></div>';
        return;
    }

    container.innerHTML = appointments.map(apt => `
        <div class="card appointment-card">
            <div class="appointment-header">
                <div class="appointment-info">
                    <h3>${apt.doctor_name}</h3>
                    <p class="doctor-specialty">${apt.doctor_specialty}</p>
                </div>
                <div>
                    <span class="status-badge status-${apt.status}">${apt.status}</span>
                    <span class="type-badge type-${apt.type}">${apt.type}</span>
                </div>
            </div>
            <div class="appointment-details">
                <div class="appointment-detail">📅 ${apt.appointment_date}</div>
                <div class="appointment-detail">⏰ ${apt.time_slot}</div>
                <div class="appointment-detail">📍 ${apt.doctor_location}</div>
                <div class="appointment-detail">📧 ${apt.doctor_name}</div>
            </div>
            ${apt.notes ? `<p><strong>Notes:</strong> ${apt.notes}</p>` : ''}
            <div class="appointment-actions">
                ${apt.status === 'confirmed' ? `
                    <button class="btn btn-warning" onclick="openRescheduleModal(${apt.id}, ${apt.doctor_id})">
                        🔄 Reschedule
                    </button>
                    <button class="btn btn-danger" onclick="cancelAppointment(${apt.id})">
                        ❌ Cancel
                    </button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

// Filter appointments
function filterAppointments(status) {
    // Update active button
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    loadMyAppointments(status);
}

// ===========================
// RESCHEDULE & CANCEL
// ===========================

// Open reschedule modal
function openRescheduleModal(appointmentId, doctorId) {
    document.getElementById('rescheduleAppointmentId').value = appointmentId;
    document.getElementById('rescheduleDoctorId').value = doctorId;
    document.getElementById('rescheduleModal').classList.add('show');
    
    // Set min date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('newDate').setAttribute('min', today);
}

// Close reschedule modal
function closeRescheduleModal() {
    document.getElementById('rescheduleModal').classList.remove('show');
    document.getElementById('rescheduleTimeSlots').innerHTML = '<p class="info-message">Select a date to see available slots</p>';
    selectedRescheduleSlot = null;
}

// Load time slots for rescheduling
async function loadRescheduleSlots() {
    const doctorId = document.getElementById('rescheduleDoctorId').value;
    const date = document.getElementById('newDate').value;

    if (!date) return;

    try {
        const response = await fetch(`${API_BASE_URL}/doctors/${doctorId}/slots?date=${date}`);
        const data = await response.json();

        if (data.success) {
            displayTimeSlots(data.availableSlots, 'rescheduleTimeSlots');
        } else {
            document.getElementById('rescheduleTimeSlots').innerHTML = '<p class="error-message">' + data.message + '</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('rescheduleTimeSlots').innerHTML = '<p class="error-message">Failed to load time slots</p>';
    }
}

// Confirm reschedule
async function confirmReschedule() {
    const appointmentId = document.getElementById('rescheduleAppointmentId').value;
    const newDate = document.getElementById('newDate').value;

    if (!newDate || !selectedRescheduleSlot) {
        alert('Please select a new date and time slot!');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/appointments/${appointmentId}/reschedule`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                appointment_date: newDate,
                time_slot: selectedRescheduleSlot
            })
        });

        const data = await response.json();

        if (data.success) {
            alert('✅ Appointment rescheduled successfully!');
            closeRescheduleModal();
            loadMyAppointments();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to reschedule appointment');
    }
}

// Cancel appointment
async function cancelAppointment(appointmentId) {
    if (!confirm('Are you sure you want to cancel this appointment?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/appointments/${appointmentId}/cancel`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            alert('✅ Appointment cancelled successfully!');
            loadMyAppointments();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to cancel appointment');
    }
}
