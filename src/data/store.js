
const INITIAL_RIDES = [
  { id: 'R01', route: 'Hà Nội - Hải Phòng', availableSeats: 3, pricePerSeat: 150000 },
  { id: 'R02', route: 'Hà Nội - Hải Phòng', availableSeats: 1, pricePerSeat: 130000 },
  { id: 'R03', route: 'Hà Nội - Ninh Bình', availableSeats: 0, pricePerSeat: 120000 }
];


const store = {
  rides: [],
  bookings: [],
  idempotencyMap: new Map(), // Lưu Idempotency-Key -> { signature, booking } để chống đặt trùng
  nextBookingNumber: 1       // Bộ đếm sinh mã đơn BK01, BK02...
};


function resetData() {
  store.rides = INITIAL_RIDES.map((ride) => ({ ...ride }));
  store.bookings = [];
  store.idempotencyMap.clear();
  store.nextBookingNumber = 1;
}


resetData();

module.exports = {
  store,
  resetData
};
