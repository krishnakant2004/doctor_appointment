# Healthcare Appointment System - Frontend

## 📂 Frontend Structure

```
frontend/
├── index.html              # Dashboard page
├── search-doctors.html     # Doctor search & booking
├── my-appointments.html    # View & manage appointments
├── styles.css              # All styling
└── app.js                  # All JavaScript logic
```

## 🚀 How to Run

### 1. Start the Backend Server
```bash
# From hackathon folder
npm start
```

### 2. Open Frontend
Open your browser and go to:
```
http://localhost:3000
```

## ✨ Features

### Dashboard (index.html)
- Save patient profile (name, email, phone, location, GPS coordinates)
- View recent appointments
- Quick action cards:
  - Find Doctors
  - Nearest Doctors
  - My Appointments
  - Emergency Booking
- Statistics: Total, Upcoming, Completed appointments

### Find Doctors (search-doctors.html)
- **Search by Specialty & Location**
- **Find 5 Nearest Doctors** (uses GPS coordinates)
- View doctor details with distance
- Book appointments with:
  - Date selection
  - Available time slots
  - Appointment type (Normal/Emergency)
  - Notes

### My Appointments (my-appointments.html)
- View all appointments
- Filter by status (All, Confirmed, Cancelled, Completed)
- **Reschedule** appointments
- **Cancel** appointments
- View appointment details

## 🎯 User Flow

1. **Setup Profile**
   - Go to Dashboard
   - Enter your details (name, email, phone, location)
   - Add GPS coordinates (latitude/longitude)
   - Click "Save Profile"

2. **Find & Book Doctor**
   - Click "Find Doctors" or "Nearest Doctors"
   - Search by specialty/location or find nearest
   - Click "Book Appointment" on any doctor
   - Select date and time slot
   - Choose Normal or Emergency
   - Add notes (optional)
   - Confirm booking

3. **Manage Appointments**
   - Go to "My Appointments"
   - View all your bookings
   - Reschedule: Select new date and time
   - Cancel: Confirm cancellation

## 🎨 Design Features

- **Responsive Design** - Works on desktop, tablet, mobile
- **Modern UI** - Clean cards, smooth animations
- **Color-coded Status**:
  - Blue: Confirmed
  - Red: Cancelled
  - Green: Completed
- **Emergency Badge** - Pulsing animation for emergency appointments
- **Distance Display** - Shows km and miles for nearest doctors

## 📱 Pages Overview

### Dashboard
- Patient profile management
- Quick action cards
- Recent appointments
- Statistics dashboard

### Search Doctors
- Filter by specialty
- Search by location
- Find nearest doctors
- Interactive booking modal

### My Appointments
- List all appointments
- Filter by status
- Reschedule modal
- Cancel functionality

## 🔧 API Integration

All API calls are in `app.js`:
- Patient: Create, Save to localStorage
- Doctors: Search, Get nearest, Get slots
- Appointments: Book, Reschedule, Cancel, List

## 💡 Tips

**GPS Coordinates Examples:**
- New York: Lat `40.7128`, Lng `-74.0060`
- Los Angeles: Lat `34.0522`, Lng `-118.2437`
- Chicago: Lat `41.8781`, Lng `-87.6298`

**To get your coordinates:**
1. Go to Google Maps
2. Right-click your location
3. Copy latitude and longitude

## 🎯 Key Functions

**Patient Management:**
- `savePatientInfo()` - Save profile to database & localStorage
- `loadPatientInfo()` - Load profile from localStorage

**Doctor Search:**
- `searchDoctors()` - Search by specialty/location
- `findNearestDoctors()` - Find 5 nearest doctors by GPS

**Booking:**
- `openBookingModal()` - Open booking form
- `loadAvailableSlots()` - Get available time slots
- `confirmBooking()` - Book appointment

**Appointments:**
- `loadMyAppointments()` - Load all patient appointments
- `filterAppointments()` - Filter by status
- `openRescheduleModal()` - Open reschedule form
- `confirmReschedule()` - Reschedule appointment
- `cancelAppointment()` - Cancel appointment

## 🌐 Browser Support

- Chrome (recommended)
- Firefox
- Edge
- Safari

## 📝 Notes

- Patient profile is saved in localStorage
- API calls require backend server running on port 3000
- All forms include validation
- Time slots are dynamically loaded based on doctor availability
- Emergency appointments can override normal slot restrictions
