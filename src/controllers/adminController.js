const Booking = require('../models/Booking');
const Event = require('../models/Event');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

exports.getStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalEvents, bookingAgg, topEvents] = await Promise.all([
    User.countDocuments(),
    Event.countDocuments(),

    Booking.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          tickets: { $sum: '$quantity' },
          revenue: { $sum: '$totalPrice' },
        },
      },
    ]),

    Booking.aggregate([
      { $match: { status: 'confirmed' } },
      {
        $group: {
          _id: '$event',
          ticketsSold: { $sum: '$quantity' },
          revenue: { $sum: '$totalPrice' },
        },
      },
      { $sort: { ticketsSold: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'events', localField: '_id', foreignField: '_id', as: 'event' } },
      { $unwind: '$event' },
      { $project: { _id: 0, eventId: '$_id', title: '$event.title', ticketsSold: 1, revenue: 1 } },
    ]),
  ]);

  const byStatus = Object.fromEntries(bookingAgg.map((b) => [b._id, b]));
  const confirmed = byStatus.confirmed || { count: 0, tickets: 0, revenue: 0 };
  const cancelled = byStatus.cancelled || { count: 0, tickets: 0, revenue: 0 };

  res.json({
    success: true,
    stats: {
      totalUsers,
      totalEvents,
      confirmedBookings: confirmed.count,
      cancelledBookings: cancelled.count,
      ticketsSold: confirmed.tickets,
      revenue: confirmed.revenue,
      topEvents,
    },
  });
});