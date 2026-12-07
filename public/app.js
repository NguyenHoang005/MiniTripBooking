const filterForm = document.getElementById('filterForm');
const searchToInput = document.getElementById('searchTo');
const clearFilterBtn = document.getElementById('clearFilterBtn');
const ridesBody = document.getElementById('ridesBody');

const bookingForm = document.getElementById('bookingForm');
const rideSelect = document.getElementById('rideId');
const customerNameInput = document.getElementById('customerName');
const seatsInput = document.getElementById('seats');
const submitBtn = document.getElementById('submitBtn');

const bookingsBody = document.getElementById('bookingsBody');
const messageBox = document.getElementById('messageBox');

let currentFilter = '';
let isSubmitting = false; // Cờ chặn double-submit ở tầng JS song song với disable nút
let idempotencyKey = generateIdempotencyKey();

function generateIdempotencyKey() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatVnd(amount) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND'
  }).format(amount);
}

function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = `message ${type}`;
}

function clearMessage() {
  messageBox.textContent = '';
  messageBox.className = 'message hidden';
}

// Helper gọi API dùng chung: parse JSON và ném Error với thông điệp từ server nếu !response.ok
async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Yêu cầu thất bại (${response.status})`);
  }
  return data;
}


function renderRidesTable(rides) {
  ridesBody.replaceChildren();

  if (rides.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 4;
    td.className = 'empty';
    td.textContent = 'Không có chuyến xe phù hợp';
    tr.appendChild(td);
    ridesBody.appendChild(tr);
    return;
  }

  for (const ride of rides) {
    const tr = document.createElement('tr');
    const cells = [
      ride.id,
      ride.route,
      String(ride.availableSeats),
      formatVnd(ride.pricePerSeat)
    ];

    for (const text of cells) {
      const td = document.createElement('td');
      td.textContent = text;
      tr.appendChild(td);
    }

    ridesBody.appendChild(tr);
  }
}

function renderRideOptions(rides) {
  const previousRideId = rideSelect.value;
  rideSelect.replaceChildren();

  for (const ride of rides) {
    const option = document.createElement('option');
    option.value = ride.id;
    option.textContent = `${ride.id} - ${ride.route} (còn ${ride.availableSeats} ghế)`;
    rideSelect.appendChild(option);
  }

  // Giữ lại chuyến đang chọn sau khi reload bảng
  if (rides.some((ride) => ride.id === previousRideId)) {
    rideSelect.value = previousRideId;
  }
}

function renderBookingsTable(bookings) {
  bookingsBody.replaceChildren();

  if (bookings.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.className = 'empty';
    td.textContent = 'Chưa có đơn đặt nào';
    tr.appendChild(td);
    bookingsBody.appendChild(tr);
    return;
  }

  for (const booking of bookings) {
    const tr = document.createElement('tr');
    const textValues = [
      booking.id,
      booking.rideId,
      booking.customerName,
      String(booking.seats),
      formatVnd(booking.totalPrice)
    ];

    for (const value of textValues) {
      const td = document.createElement('td');
      td.textContent = value;
      tr.appendChild(td);
    }

    const statusTd = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `badge ${booking.status === 'BOOKED' ? 'badge-booked' : 'badge-cancelled'}`;
    badge.textContent = booking.status;
    statusTd.appendChild(badge);
    tr.appendChild(statusTd);

    // Chỉ hiển thị nút "Hủy đơn" khi đơn đang ở trạng thái BOOKED
    const actionTd = document.createElement('td');
    if (booking.status === 'BOOKED') {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn-danger';
      cancelBtn.textContent = 'Hủy đơn';
      cancelBtn.addEventListener('click', () => handleCancelBooking(booking.id, cancelBtn));
      actionTd.appendChild(cancelBtn);
    } else {
      actionTd.textContent = '—';
    }
    tr.appendChild(actionTd);

    bookingsBody.appendChild(tr);
  }
}

async function loadRides() {
  const allRides = await fetchJson('/rides');
  renderRideOptions(allRides); // Dropdown luôn hiển thị đủ các chuyến dù bảng đang lọc

  if (currentFilter) {
    const query = encodeURIComponent(currentFilter);
    const filteredRides = await fetchJson(`/rides?to=${query}`);
    renderRidesTable(filteredRides);
  } else {
    renderRidesTable(allRides);
  }
}

async function loadBookings() {
  const bookings = await fetchJson('/bookings');
  renderBookingsTable(bookings);
}

async function refreshAll() {
  await Promise.all([loadRides(), loadBookings()]);
}

filterForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage();
  currentFilter = searchToInput.value.trim();

  try {
    await loadRides();
  } catch (err) {
    showMessage(err.message, 'error');
  }
});

clearFilterBtn.addEventListener('click', async () => {
  clearMessage();
  searchToInput.value = '';
  currentFilter = '';

  try {
    await loadRides();
  } catch (err) {
    showMessage(err.message, 'error');
  }
});

// Tạo Idempotency-Key mới mỗi khi người dùng thay đổi dữ liệu form
rideSelect.addEventListener('change', () => {
  idempotencyKey = generateIdempotencyKey();
});

for (const input of [customerNameInput, seatsInput]) {
  input.addEventListener('input', () => {
    idempotencyKey = generateIdempotencyKey();
  });
}

bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (isSubmitting) return;

  clearMessage();
  isSubmitting = true;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Đang đặt...';

  // Ép kiểu sang number (hoặc null nếu để trống) 
  const rawSeats = seatsInput.value.trim();
  const seats = rawSeats === '' ? null : Number(rawSeats);

  try {
    const booking = await fetchJson('/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey
      },
      body: JSON.stringify({
        rideId: rideSelect.value,
        customerName: customerNameInput.value,
        seats
      })
    });

    idempotencyKey = generateIdempotencyKey();
    customerNameInput.value = '';
    seatsInput.value = '1';

    await refreshAll();
    showMessage(
      `Đặt ghế thành công! Mã đơn: ${booking.id} (${booking.seats} ghế - ${formatVnd(booking.totalPrice)})`,
      'success'
    );
  } catch (err) {
    showMessage(err.message, 'error');
  } finally {
    isSubmitting = false;
    submitBtn.disabled = false;
    submitBtn.textContent = 'Đặt ghế';
  }
});

async function handleCancelBooking(bookingId, button) {
  clearMessage();
  button.disabled = true; // Khóa nút Hủy ngay khi bấm để tránh gửi 2 lần liên tiếp
  button.textContent = 'Đang hủy...';

  try {
    const cancelled = await fetchJson(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: 'PATCH'
    });

    await refreshAll();
    showMessage(`Đã hủy đơn ${cancelled.id} và hoàn ghế thành công.`, 'success');
  } catch (err) {
    button.disabled = false;
    button.textContent = 'Hủy đơn';
    showMessage(err.message, 'error');
  }
}

refreshAll().catch((err) => {
  showMessage(err.message, 'error');
});
