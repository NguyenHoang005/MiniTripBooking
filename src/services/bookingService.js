const { store } = require('../data/store');

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}
//chuyển đổi chữ hoa thường để lọc không phân biệt dấu
function normalizeText(str) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .trim()
    .toLowerCase();
}

// Chỉ lấy phần điểm đến sau dấu '-' để tránh lọc nhầm sang điểm đi 
function getDestination(route) {
  const dashIndex = route.indexOf('-');
  if (dashIndex === -1) return '';
  return normalizeText(route.slice(dashIndex + 1)); // lấy phía sau dấu -
}

function getRides(to) {
  const keyword = typeof to === 'string' ? normalizeText(to) : '';//kiểm tra xem có phải string không rồi lấy chuỗi
  const rides = keyword
    ? store.rides.filter((ride) => getDestination(ride.route).includes(keyword))
    : store.rides;


  return rides.map((ride) => ({ ...ride }));
}

function createBooking(payload, idempotencyKey) {
  if (!payload || typeof payload !== 'object') {
    throw new AppError('Dữ liệu đặt ghế không hợp lệ', 400);
  }

  const { rideId, customerName, seats } = payload;

  // 1. Validate 
  if (typeof customerName !== 'string' || customerName.trim().length === 0) {
    throw new AppError('Tên khách hàng không được để trống', 400);
  }

  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1 || seats > 4) {
    throw new AppError('Số ghế phải là số nguyên từ 1 đến 4', 400);
  }

  if (typeof rideId !== 'string' || rideId.trim().length === 0) {
    throw new AppError('Mã chuyến xe không hợp lệ', 400);
  }

  const normalizedRideId = rideId.trim();
  const normalizedName = customerName.trim();
  const normalizedKey = typeof idempotencyKey === 'string' ? idempotencyKey.trim() : '';
  const requestSignature = `${normalizedRideId}|${normalizedName}|${seats}`;

  if (normalizedKey && store.idempotencyMap.has(normalizedKey)) {
    const cached = store.idempotencyMap.get(normalizedKey);
    if (cached.signature !== requestSignature) {
      throw new AppError('Idempotency-Key đã được sử dụng cho yêu cầu khác', 409);
    }
    return { ...cached.booking };
  }

  // 3. Kiểm tra chuyến xe tồn tại và còn đủ ghế
  const ride = store.rides.find((r) => r.id === normalizedRideId);
  if (!ride) {
    throw new AppError(`Không tìm thấy chuyến xe ${normalizedRideId}`, 404);
  }

  if (ride.availableSeats < seats) {
    throw new AppError('Chuyến xe không đủ ghế trống', 409);
  }

  // 4. Tạo đơn và trừ ghế đồng thời
  const booking = {
    id: `BK${String(store.nextBookingNumber).padStart(2, '0')}`,
    rideId: ride.id,
    customerName: normalizedName,
    seats,
    totalPrice: ride.pricePerSeat * seats,
    status: 'BOOKED'
  };

  store.nextBookingNumber += 1;
  ride.availableSeats -= seats;
  store.bookings.push(booking);

  if (normalizedKey) {
    store.idempotencyMap.set(normalizedKey, {
      signature: requestSignature,
      booking: { ...booking }
    });
  }

  return { ...booking };
}

function getBookings() {
  return store.bookings.map((booking) => ({ ...booking }));
}

function cancelBooking(bookingId) {
  const booking = store.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    throw new AppError(`Không tìm thấy đơn đặt ${bookingId}`, 404);
  }

  // Chặn hủy lặp lại để tuyệt đối không hoàn ghế lần thứ 2
  if (booking.status === 'CANCELLED') {
    throw new AppError('Đơn đặt này đã bị hủy trước đó', 409);
  }

  const ride = store.rides.find((r) => r.id === booking.rideId);
  if (!ride) {
    throw new AppError(`Không tìm thấy chuyến xe ${booking.rideId}`, 404);
  }

  booking.status = 'CANCELLED';
  ride.availableSeats += booking.seats;

  return { ...booking };
}

module.exports = {
  AppError,
  getRides,
  createBooking,
  getBookings,
  cancelBooking
};
