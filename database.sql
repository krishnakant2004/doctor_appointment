-- Create Database
CREATE DATABASE healthcare_db;

-- Connect to the database
\c healthcare_db;

-- Users Table (Patients and Doctors)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(20) NOT NULL CHECK (role IN ('patient', 'doctor')),
    specialty VARCHAR(100), -- For doctors only
    location VARCHAR(255),
    latitude DECIMAL(10, 8), -- Latitude coordinate for location
    longitude DECIMAL(11, 8), -- Longitude coordinate for location
    available_slots JSONB, -- For doctors: {"monday": ["09:00", "10:00"], "tuesday": [...]}
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Appointments Table
CREATE TABLE appointments (
    id SERIAL PRIMARY KEY,
    patient_id INTEGER REFERENCES users(id),
    doctor_id INTEGER REFERENCES users(id),
    appointment_date DATE NOT NULL,
    time_slot VARCHAR(10) NOT NULL, -- e.g., "09:00"
    type VARCHAR(20) NOT NULL CHECK (type IN ('normal', 'emergency')),
    status VARCHAR(20) DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled', 'completed')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Emergency Queue Table
CREATE TABLE emergency_queue (
    id SERIAL PRIMARY KEY,
    patient_id INTEGER REFERENCES users(id),
    doctor_id INTEGER REFERENCES users(id),
    appointment_id INTEGER REFERENCES appointments(id),
    priority INTEGER DEFAULT 1, -- Higher number = higher priority (1-10 scale)
    reason VARCHAR(100), -- Emergency reason: chest_pain, unconscious, etc.
    symptoms TEXT, -- Detailed symptoms description
    status VARCHAR(20) DEFAULT 'waiting' CHECK (status IN ('waiting', 'assigned', 'completed')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_specialty ON users(specialty);
CREATE INDEX idx_users_location ON users(location);
CREATE INDEX idx_appointments_date ON appointments(appointment_date);
CREATE INDEX idx_appointments_doctor ON appointments(doctor_id);
CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_emergency_queue_status ON emergency_queue(status);

-- Insert Sample Doctors (with lat/long coordinates)
INSERT INTO users (name, email, phone, role, specialty, location, latitude, longitude, available_slots) VALUES
('Dr. John Smith', 'john.smith@hospital.com', '555-0101', 'doctor', 'Cardiology', 'New York', 40.7128, -74.0060,
 '{"monday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "tuesday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "wednesday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "thursday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "friday": ["09:00", "10:00", "11:00", "14:00", "15:00"]}'::jsonb),

('Dr. Sarah Johnson', 'sarah.johnson@hospital.com', '555-0102', 'doctor', 'Neurology', 'New York', 40.7589, -73.9851,
 '{"monday": ["10:00", "11:00", "13:00", "14:00", "16:00"], "tuesday": ["10:00", "11:00", "13:00", "14:00", "16:00"], "wednesday": ["10:00", "11:00", "13:00", "14:00", "16:00"], "thursday": ["10:00", "11:00", "13:00", "14:00", "16:00"], "friday": ["10:00", "11:00", "13:00", "14:00", "16:00"]}'::jsonb),

('Dr. Michael Chen', 'michael.chen@hospital.com', '555-0103', 'doctor', 'Pediatrics', 'Los Angeles', 34.0522, -118.2437,
 '{"monday": ["08:00", "09:00", "10:00", "11:00", "15:00", "16:00"], "tuesday": ["08:00", "09:00", "10:00", "11:00", "15:00", "16:00"], "wednesday": ["08:00", "09:00", "10:00", "11:00", "15:00", "16:00"], "thursday": ["08:00", "09:00", "10:00", "11:00", "15:00", "16:00"], "friday": ["08:00", "09:00", "10:00", "11:00", "15:00", "16:00"]}'::jsonb),

('Dr. Emily Brown', 'emily.brown@hospital.com', '555-0104', 'doctor', 'Dermatology', 'Chicago', 41.8781, -87.6298,
 '{"monday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "tuesday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "wednesday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "thursday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "friday": ["09:00", "10:00", "11:00", "14:00", "15:00"]}'::jsonb),

('Dr. David Wilson', 'david.wilson@hospital.com', '555-0105', 'doctor', 'Orthopedics', 'Chicago', 41.8500, -87.6500,
 '{"monday": ["08:00", "09:00", "10:00", "13:00", "14:00", "15:00"], "tuesday": ["08:00", "09:00", "10:00", "13:00", "14:00", "15:00"], "wednesday": ["08:00", "09:00", "10:00", "13:00", "14:00", "15:00"], "thursday": ["08:00", "09:00", "10:00", "13:00", "14:00", "15:00"], "friday": ["08:00", "09:00", "10:00", "13:00", "14:00", "15:00"]}'::jsonb),

('Dr. Anna Martinez', 'anna.martinez@hospital.com', '555-0106', 'doctor', 'Cardiology', 'New York', 40.7300, -73.9950,
 '{"monday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "tuesday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "wednesday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "thursday": ["09:00", "10:00", "11:00", "14:00", "15:00"], "friday": ["09:00", "10:00", "11:00", "14:00", "15:00"]}'::jsonb),

('Dr. James Lee', 'james.lee@hospital.com', '555-0107', 'doctor', 'Cardiology', 'Los Angeles', 34.0400, -118.2500,
 '{"monday": ["10:00", "11:00", "13:00", "14:00", "16:00"], "tuesday": ["10:00", "11:00", "13:00", "14:00", "16:00"], "wednesday": ["10:00", "11:00", "13:00", "14:00", "16:00"], "thursday": ["10:00", "11:00", "13:00", "14:00", "16:00"], "friday": ["10:00", "11:00", "13:00", "14:00", "16:00"]}'::jsonb),

('Dr. Lisa Wang', 'lisa.wang@hospital.com', '555-0108', 'doctor', 'Pediatrics', 'New York', 40.7500, -73.9700,
 '{"monday": ["08:00", "09:00", "10:00", "11:00", "15:00", "16:00"], "tuesday": ["08:00", "09:00", "10:00", "11:00", "15:00", "16:00"], "wednesday": ["08:00", "09:00", "10:00", "11:00", "15:00", "16:00"], "thursday": ["08:00", "09:00", "10:00", "11:00", "15:00", "16:00"], "friday": ["08:00", "09:00", "10:00", "11:00", "15:00", "16:00"]}'::jsonb);

-- Insert Sample Patients (with lat/long coordinates)
INSERT INTO users (name, email, phone, role, location, latitude, longitude) VALUES
('Alice Williams', 'alice.w@email.com', '555-1001', 'patient', 'New York', 40.7200, -74.0100),
('Bob Martinez', 'bob.m@email.com', '555-1002', 'patient', 'Los Angeles', 34.0600, -118.2300),
('Carol Davis', 'carol.d@email.com', '555-1003', 'patient', 'Chicago', 41.8700, -87.6400);
