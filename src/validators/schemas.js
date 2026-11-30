const { z } = require('zod');

const register = z.object({
  name: z.string().min(2).max(50),
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

const login = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const createEvent = z.object({
  title: z.string().min(3).max(150),
  description: z.string().max(2000).optional(),
  venue: z.string().min(2),
  city: z.string().min(2),
  category: z
    .enum(['concert', 'movie', 'sports', 'theatre', 'conference', 'other'])
    .optional(),
  date: z.coerce.date().refine((d) => d > new Date(), 'Date must be in the future'),
  price: z.number().min(0),
  totalSeats: z.number().int().min(1),
});

const updateEvent = createEvent.partial().extend({
  status: z.enum(['active', 'cancelled']).optional(),
});

const createBooking = z.object({
  eventId: z.string().length(24, 'Invalid event id'),
  quantity: z.number().int().min(1).max(10),
});

module.exports = { register, login, createEvent, updateEvent, createBooking };