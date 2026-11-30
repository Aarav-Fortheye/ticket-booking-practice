const crypto = require('crypto');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const makeReference = () => 'TKT-' + crypto.randomBytes(4).toString('hex').toUpperCase();

exports.createBooking = asyncHandler(async (req, res) => {
  const { eventId, quantity } = req.body;

  const event = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'active',
      date: { $gt: new Date() },
      availableSeats: { $gte: quantity },
    },
    { $inc: { availableSeats: -quantity } },
    { new: true }
  );

  if (!event) {
    throw new ApiError(400, 'Event unavailable, already started, or not enough seats left');
  }

  try {
    const booking = await Booking.create({
      user: req.user._id,
      event: event._id,
      quantity,
      totalPrice: event.price * quantity,
      reference: makeReference(),
    });
    res.status(201).json({ success: true, booking });
  } catch (err) {
    await Event.updateOne({ _id: eventId }, { $inc: { availableSeats: quantity } });
    throw err;
  }
});

exports.getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('event', 'title venue city date price')
    .sort({ createdAt: -1 });
  res.json({ success: true, count: bookings.length, bookings });
});

exports.getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('event', 'title venue city date price')
    .populate('user', 'name email');
  if (!booking) throw new ApiError(404, 'Booking not found');

  const isOwner = booking.user._id.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not allowed to view this booking');
  }
  res.json({ success: true, booking });
});

exports.cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');

  const isOwner = booking.user.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not allowed to cancel this booking');
  }

  const event = await Event.findById(booking.event);
  if (event && event.date <= new Date()) {
    throw new ApiError(400, 'Cannot cancel after the event has started');
  }

  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: new Date() },
    { new: true }
  );
  if (!cancelled) throw new ApiError(400, 'Booking is already cancelled');

  await Event.updateOne({ _id: booking.event }, { $inc: { availableSeats: booking.quantity } });

  res.json({ success: true, booking: cancelled });
});

exports.getAllBookings = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);

  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.event) filter.event = req.query.event;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('event', 'title date')
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  res.json({ success: true, page, totalPages: Math.ceil(total / limit), total, bookings });
});