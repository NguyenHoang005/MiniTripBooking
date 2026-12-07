const path = require('path');
const express = require('express');
const bookingService = require('./services/bookingService');
const { AppError } = bookingService;

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON request body 
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

//gọi bookingService và trả JSON 
app.get('/rides', (req, res) => {
  const rides = bookingService.getRides(req.query.to);
  res.status(200).json(rides);
});

app.post('/bookings', (req, res) => {
  const idempotencyKey = req.get('Idempotency-Key');
  const booking = bookingService.createBooking(req.body, idempotencyKey);
  res.status(201).json(booking);
});

app.get('/bookings', (req, res) => {
  const bookings = bookingService.getBookings();
  res.status(200).json(bookings);
});

app.patch('/bookings/:id/cancel', (req, res) => {
  const booking = bookingService.cancelBooking(req.params.id);
  res.status(200).json(booking);
});

// Error middleware 
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'JSON body không hợp lệ' });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  console.error(err);
  return res.status(500).json({ error: 'Lỗi hệ thống nội bộ' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Mini Trip Booking server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
