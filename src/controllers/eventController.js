const Event = require('../models/Event');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.getEvents = asyncHandler(async (req, res) => {
  const { q, city, category, upcoming } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);

  const filter = { status: 'active' };
  if (q) filter.$text = { $search: q };
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
  if (category) filter.category = category;
  if (upcoming === 'true') filter.date = { $gt: new Date() };

  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort({ date: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Event.countDocuments(filter),
  ]);

  res.json({
    success: true,
    page,
    totalPages: Math.ceil(total / limit),
    total,
    events,
  });
});

exports.getEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new ApiError(404, 'Event not found');
  res.json({ success: true, event });
});

exports.createEvent = asyncHandler(async (req, res) => {
  const event = await Event.create({
    ...req.body,
    availableSeats: req.body.totalSeats,
    createdBy: req.user._id,
  });
  res.status(201).json({ success: true, event });
});

exports.updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new ApiError(404, 'Event not found');

  if (req.body.totalSeats !== undefined) {
    const booked = event.totalSeats - event.availableSeats;
    if (req.body.totalSeats < booked) {
      throw new ApiError(400, `Cannot reduce seats below already booked (${booked})`);
    }
    event.availableSeats = req.body.totalSeats - booked;
  }

  Object.assign(event, req.body);
  await event.save();
  res.json({ success: true, event });
});

exports.deleteEvent = asyncHandler(async (req, res) => {
  const hasBookings = await Booking.exists({
    event: req.params.id,
    status: 'confirmed',
  });
  if (hasBookings) {
    throw new ApiError(409, 'Event has active bookings. Set status to "cancelled" instead.');
  }

  const event = await Event.findByIdAndDelete(req.params.id);
  if (!event) throw new ApiError(404, 'Event not found');
  res.json({ success: true, message: 'Event deleted' });
});