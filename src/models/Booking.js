const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    totalPrice: { type: Number, required: true },
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
    reference: { type: String, unique: true },
    cancelledAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);