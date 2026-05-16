document.addEventListener('DOMContentLoaded', () => {
    // State Management
    let rooms = [];
    let bookings = [];

    // Initialize Rooms with Floors
    function initRooms() {
        // Clear old data if structure changed
        const savedRooms = localStorage.getItem('hotel_rooms_v2');
        const savedBookings = localStorage.getItem('hotel_bookings_v2');

        if (savedRooms) {
            rooms = JSON.parse(savedRooms);
        } else {
            // Generate rooms: 101-110, 201-210, 301-310, 401-410
            const floors = [1, 2, 3, 4];
            let idCounter = 1;
            floors.forEach(floor => {
                for (let i = 1; i <= 10; i++) {
                    const roomNum = (floor * 100) + i;
                    rooms.push({
                        id: idCounter++,
                        number: roomNum,
                        floor: floor,
                        status: 'available', // available, booked, maintenance, cleaning
                        type: i > 8 ? 'Royal Suite' : (i > 5 ? 'Double Room' : 'Single Room'),
                        price: i > 8 ? 500 : (i > 5 ? 300 : 200)
                    });
                }
            });
            saveToLocalStorage();
        }

        if (savedBookings) {
            bookings = JSON.parse(savedBookings);
        }
        
        renderRooms();
        updateStats();
        updateRoomSelect();
        renderBookings();
    }

    function saveToLocalStorage() {
        localStorage.setItem('hotel_rooms_v2', JSON.stringify(rooms));
        localStorage.setItem('hotel_bookings_v2', JSON.stringify(bookings));
    }

    // Navigation & Mobile Menu
    const navItems = document.querySelectorAll('.sidebar nav ul li');
    const sections = document.querySelectorAll('.content-section');
    const sidebar = document.querySelector('.sidebar');
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    
    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);

    function toggleMobileMenu() {
        sidebar.classList.toggle('active');
        overlay.classList.toggle('active');
    }

    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', toggleMobileMenu);
    }

    overlay.addEventListener('click', toggleMobileMenu);

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const target = item.getAttribute('data-target');
            
            navItems.forEach(nav => nav.classList.remove('active'));
            sections.forEach(sec => sec.classList.remove('active'));
            
            item.classList.add('active');
            document.getElementById(target).classList.add('active');

            // Close menu on mobile after selection
            if (window.innerWidth <= 768) {
                toggleMobileMenu();
            }
        });
    });

    // Render Rooms Grid
    function renderRooms() {
        const roomsGrid = document.getElementById('rooms-grid');
        if (!roomsGrid) return;
        roomsGrid.innerHTML = '';

        rooms.forEach(room => {
            const roomCard = document.createElement('div');
            roomCard.className = `room-card ${room.status}`;
            
            let statusText = 'Available';
            if (room.status === 'booked') statusText = 'Booked';
            if (room.status === 'maintenance') statusText = 'Maintenance';
            if (room.status === 'cleaning') statusText = 'Cleaning';

            roomCard.innerHTML = `
                <i class="fas ${room.type === 'Royal Suite' ? 'fa-crown' : 'fa-bed'}"></i>
                <div class="room-number">Room ${room.number}</div>
                <div class="status">${statusText}</div>
                <div class="room-actions">
                    <button class="btn-small btn-maint" onclick="event.stopPropagation(); changeStatus(${room.id}, 'maintenance')"><i class="fas fa-tools"></i></button>
                    <button class="btn-small btn-clean" onclick="event.stopPropagation(); changeStatus(${room.id}, 'cleaning')"><i class="fas fa-broom"></i></button>
                    <button class="btn-small btn-avail" onclick="event.stopPropagation(); changeStatus(${room.id}, 'available')"><i class="fas fa-check"></i></button>
                </div>
            `;
            roomCard.onclick = () => showRoomDetails(room);
            roomsGrid.appendChild(roomCard);
        });
    }

    // Change Room Status (Maintenance/Cleaning)
    window.changeStatus = (roomId, newStatus) => {
        const roomIndex = rooms.findIndex(r => r.id === roomId);
        if (roomIndex !== -1) {
            if (rooms[roomIndex].status === 'booked' && newStatus !== 'booked') {
                if (!confirm('The room is currently booked, do you want to change its status?')) return;
                // If moving from booked, we should ideally handle the booking removal
                bookings = bookings.filter(b => b.roomId !== roomId);
            }
            rooms[roomIndex].status = newStatus;
            saveToLocalStorage();
            renderRooms();
            updateStats();
            updateRoomSelect();
            renderBookings();
        }
    };

    // Update Dashboard Stats
    function updateStats() {
        const available = rooms.filter(r => r.status === 'available').length;
        const booked = rooms.filter(r => r.status === 'booked').length;
        const maintenance = rooms.filter(r => r.status === 'maintenance').length;
        const cleaning = rooms.filter(r => r.status === 'cleaning').length;

        document.getElementById('available-rooms').textContent = available;
        document.getElementById('booked-rooms').textContent = booked;
        document.getElementById('maintenance-rooms').textContent = maintenance;
        document.getElementById('cleaning-rooms').textContent = cleaning;
    }

    // Update Room Selection in Form
    function updateRoomSelect() {
        const select = document.getElementById('room-select');
        if (!select) return;
        select.innerHTML = '<option value="">Select an available room</option>';
        
        rooms.filter(r => r.status === 'available').forEach(room => {
            const option = document.createElement('option');
            option.value = room.id;
            option.textContent = `Room ${room.number} (${room.type})`;
            select.appendChild(option);
        });
    }

    // Handle Booking Form
    const bookingForm = document.getElementById('booking-form');
    if (bookingForm) {
        bookingForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const guestName = document.getElementById('guest-name').value;
            const roomId = parseInt(document.getElementById('room-select').value);
            const checkoutDate = document.getElementById('checkout-date').value;

            if (!roomId) return alert('Please select a room');

            // Update Room Status
            const roomIndex = rooms.findIndex(r => r.id === roomId);
            rooms[roomIndex].status = 'booked';

            // Add Booking Record
            const newBooking = {
                id: Date.now(),
                roomId: roomId,
                roomNumber: rooms[roomIndex].number,
                guestName: guestName,
                bookingDate: new Date().toLocaleDateString('en-US'),
                checkoutDate: checkoutDate
            };

            bookings.push(newBooking);
            
            saveToLocalStorage();
            renderRooms();
            updateStats();
            updateRoomSelect();
            renderBookings();
            
            bookingForm.reset();
            alert('Booking successful!');
        });
    }

    // Render Bookings Table
    function renderBookings() {
        const bookingsList = document.getElementById('bookings-list');
        if (!bookingsList) return;
        bookingsList.innerHTML = '';

        bookings.forEach(booking => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>Room ${booking.roomNumber}</td>
                <td>${booking.guestName}</td>
                <td>${booking.bookingDate}</td>
                <td>${booking.checkoutDate}</td>
                <td>
                    <button class="btn-delete" onclick="deleteBooking(${booking.id}, ${booking.roomId})">
                        <i class="fas fa-sign-out-alt"></i> Check-out
                    </button>
                </td>
            `;
            bookingsList.appendChild(row);
        });
    }

    // Delete Booking (Check-out)
    window.deleteBooking = (bookingId, roomId) => {
        if (confirm('Are you sure you want to check out this guest? The room status will automatically be set to "Cleaning".')) {
            bookings = bookings.filter(b => b.id !== bookingId);
            
            const roomIndex = rooms.findIndex(r => r.id === roomId);
            if (roomIndex !== -1) {
                rooms[roomIndex].status = 'cleaning'; // Auto set to cleaning after checkout
            }

            saveToLocalStorage();
            renderRooms();
            updateStats();
            updateRoomSelect();
            renderBookings();
        }
    };

    // Room Details Modal
    const modal = document.getElementById('room-modal');
    const span = document.getElementsByClassName('close')[0];

    function showRoomDetails(room) {
        const modalTitle = document.getElementById('modal-title');
        const modalBody = document.getElementById('modal-body');
        
        modalTitle.textContent = `Room Details: Room ${room.number}`;
        
        const booking = bookings.find(b => b.roomId === room.id);
        
        let statusLabel = 'Available';
        if (room.status === 'booked') statusLabel = 'Booked';
        if (room.status === 'maintenance') statusLabel = 'Under Maintenance';
        if (room.status === 'cleaning') statusLabel = 'Under Cleaning';

        modalBody.innerHTML = `
            <p><strong>Floor:</strong> ${room.floor}</p>
            <p><strong>Type:</strong> ${room.type}</p>
            <p><strong>Price:</strong> ${room.price} SAR / Night</p>
            <p><strong>Status:</strong> ${statusLabel}</p>
            ${booking ? `
                <hr style="margin: 15px 0;">
                <p><strong>Guest Name:</strong> ${booking.guestName}</p>
                <p><strong>Booking Date:</strong> ${booking.bookingDate}</p>
                <p><strong>Check-out Date:</strong> ${booking.checkoutDate}</p>
            ` : ''}
        `;
        
        modal.style.display = 'block';
    }

    if (span) {
        span.onclick = () => modal.style.display = 'none';
    }
    window.onclick = (event) => {
        if (event.target == modal) modal.style.display = 'none';
    };

    // Initialize the app
    initRooms();
});