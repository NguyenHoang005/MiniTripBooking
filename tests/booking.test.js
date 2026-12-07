const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const { resetData } = require('../src/data/store');
const bookingService = require('../src/services/bookingService');

function getRideById(id) {
  return bookingService.getRides().find((ride) => ride.id === id);
}

describe('bookingService - 6 kịch bản kiểm thử tuần tự', () => {
  let r02BookingId;

  before(() => {
    resetData();
  });

  it('1. Đặt R01 2 ghế -> thành công, totalPrice === 300000, R01 còn 1 ghế', () => {
    const booking = bookingService.createBooking({
      rideId: 'R01',
      customerName: 'Nguyễn Văn A',
      seats: 2
    });

    assert.equal(booking.totalPrice, 300000);
    assert.equal(booking.status, 'BOOKED');
    assert.equal(getRideById('R01').availableSeats, 1);
  });

  it('2. Đặt R02 2 ghế -> ném lỗi status 409, R02 vẫn còn 1 ghế', () => {
    assert.throws(
      () => bookingService.createBooking({
        rideId: 'R02',
        customerName: 'Trần Thị B',
        seats: 2
      }),
      (err) => err instanceof bookingService.AppError && err.statusCode === 409
    );

    assert.equal(getRideById('R02').availableSeats, 1);
  });

  it('3. Đặt R02 1 ghế -> thành công, totalPrice === 130000, R02 còn 0 ghế', () => {
    const booking = bookingService.createBooking({
      rideId: 'R02',
      customerName: 'Trần Thị B',
      seats: 1
    });

    r02BookingId = booking.id;
    assert.equal(booking.totalPrice, 130000);
    assert.equal(booking.status, 'BOOKED');
    assert.equal(getRideById('R02').availableSeats, 0);
  });

  it('4. Hủy đơn vừa đặt của R02 -> thành công, status === "CANCELLED", R02 hoàn lại 1 ghế', () => {
    const cancelled = bookingService.cancelBooking(r02BookingId);

    assert.equal(cancelled.status, 'CANCELLED');
    assert.equal(getRideById('R02').availableSeats, 1);
  });

  it('5. Hủy lại chính đơn R02 đó lần nữa -> ném lỗi status 409, R02 vẫn còn 1 ghế', () => {
    assert.throws(
      () => bookingService.cancelBooking(r02BookingId),
      (err) => err instanceof bookingService.AppError && err.statusCode === 409
    );

    assert.equal(getRideById('R02').availableSeats, 1);
  });

  it('6. Đặt với seats = 0, 1.5, 5 và customerName = "   " -> ném lỗi status 400, không tạo thêm đơn', () => {
    const bookingsBefore = bookingService.getBookings().length;

    const invalidPayloads = [
      { rideId: 'R01', customerName: 'Lê Văn C', seats: 0 },
      { rideId: 'R01', customerName: 'Lê Văn C', seats: 1.5 },
      { rideId: 'R01', customerName: 'Lê Văn C', seats: 5 },
      { rideId: 'R01', customerName: '   ', seats: 1 }
    ];

    for (const payload of invalidPayloads) {
      assert.throws(
        () => bookingService.createBooking(payload),
        (err) => err instanceof bookingService.AppError && err.statusCode === 400
      );
    }

    assert.equal(bookingService.getBookings().length, bookingsBefore);
  });
});
