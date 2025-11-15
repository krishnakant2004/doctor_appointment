# Healthcare Appointment Scheduling System - Backend

A simple backend API for healthcare appointment scheduling with doctor search, appointment booking, emergency queue management, and rescheduling capabilities.

## Features

- 🔍 **Doctor Search** - Search doctors by specialty and location
- 📅 **Appointment Booking** - Book normal or emergency appointments
- 🚨 **Emergency Queue** - Priority-based emergency appointment handling
- 🔄 **Reschedule/Cancel** - Manage existing appointments
- ⏰ **Real-time Slot Checking** - Prevent double-booking

## Tech Stack

- Node.js + Express.js
- PostgreSQL
- No authentication (simplified for hackathon)

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup PostgreSQL Database
```bash
# Make sure PostgreSQL is running
# Create database and tables
psql -U postgres -f database.sql
```

### 3. Configure Environment
Edit `.env` file with your PostgreSQL credentials:
```
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=healthcare_db
DB_USER=postgres
DB_PASSWORD=your_password
```

### 4. Run Server
```bash
npm start
# or for development with auto-reload:
npm run dev
```

Server will run on `http://localhost:3000`

## API Endpoints

### Doctors
- `GET /api/doctors/search?specialty=Cardiology&location=New York` - Search doctors
- `GET /api/doctors/nearest?latitude=40.7128&longitude=-74.0060&specialty=Cardiology&limit=5` - Find nearest doctors
- `GET /api/doctors/:id` - Get doctor details
- `GET /api/doctors/:id/slots?date=2025-11-15` - Get available slots

### Appointments
- `POST /api/appointments/book` - Book appointment (normal/emergency)
- `GET /api/appointments` - Get all appointments (with filters)
- `GET /api/appointments/:id` - Get appointment by ID
- `PUT /api/appointments/:id/reschedule` - Reschedule appointment
- `DELETE /api/appointments/:id/cancel` - Cancel appointment

### Emergency Queue
- `GET /api/emergency/queue` - Get emergency queue
- `GET /api/emergency/position/:patient_id` - Get queue position

### Patients
- `POST /api/patients` - Create patient
- `GET /api/patients` - Get all patients
- `GET /api/patients/:id` - Get patient by ID

## Sample API Calls

### Search Doctors
```bash
curl http://localhost:3000/api/doctors/search?specialty=Cardiology
```

### Find Nearest Doctors (by GPS coordinates)
```bash
# Find 5 nearest Cardiologists
curl "http://localhost:3000/api/doctors/nearest?latitude=40.7128&longitude=-74.0060&specialty=Cardiology&limit=5"

# Find 5 nearest doctors of any specialty
curl "http://localhost:3000/api/doctors/nearest?latitude=40.7128&longitude=-74.0060&limit=5"
```

### Get Available Slots
```bash
curl http://localhost:3000/api/doctors/1/slots?date=2025-11-15
```

### Book Normal Appointment
```bash
curl -X POST http://localhost:3000/api/appointments/book \
  -H "Content-Type: application/json" \
  -d '{
    "patient_id": 6,
    "doctor_id": 1,
    "appointment_date": "2025-11-15",
    "time_slot": "09:00",
    "type": "normal",
    "notes": "Regular checkup"
  }'
```

### Book Emergency Appointment
```bash
curl -X POST http://localhost:3000/api/appointments/book \
  -H "Content-Type: application/json" \
  -d '{
    "patient_id": 6,
    "doctor_id": 1,
    "appointment_date": "2025-11-15",
    "time_slot": "10:00",
    "type": "emergency",
    "notes": "Chest pain - urgent"
  }'
```

### Reschedule Appointment
```bash
curl -X PUT http://localhost:3000/api/appointments/1/reschedule \
  -H "Content-Type: application/json" \
  -d '{
    "appointment_date": "2025-11-16",
    "time_slot": "14:00"
  }'
```

### Cancel Appointment
```bash
curl -X DELETE http://localhost:3000/api/appointments/1/cancel
```

## Database Structure

### Tables
- **users** - Both patients and doctors
- **appointments** - All bookings
- **emergency_queue** - Emergency priority queue

### Sample Data
The `database.sql` file includes:
- 5 sample doctors with different specialties
- 3 sample patients
- Pre-configured availability slots

## Key Features

### Doctor Search
- Search by specialty (Cardiology, Neurology, Pediatrics, etc.)
- Search by location (New York, Los Angeles, Chicago, etc.)
- Combines both filters

### Appointment Types
- **Normal** - Regular appointments with slot validation
- **Emergency** - Priority appointments, added to emergency queue

### Emergency Queue
- Automatic priority assignment
- Queue position tracking
- Sorted by priority and time

### Slot Management
- Prevents double-booking
- Real-time availability checking
- Weekly schedule pattern for doctors

## Project Structure
```
hackathon/
├── src/
│   ├── config/
│   │   └── db.js              # Database connection
│   ├── routes/
│   │   ├── doctors.js         # Doctor endpoints
│   │   ├── appointments.js    # Appointment endpoints
│   │   ├── emergency.js       # Emergency queue endpoints
│   │   └── patients.js        # Patient endpoints
│   └── app.js                 # Express app setup
├── database.sql               # Database schema & seed data
├── .env                       # Environment variables
├── server.js                  # Entry point
└── package.json
```

## Notes
- No authentication required (simplified for hackathon)
- Emergency appointments can override slot availability
- All timestamps in UTC
- CORS enabled for frontend integration
