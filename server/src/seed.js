// Fills the database with demo data:  npm run seed   (or: docker compose exec server npm run seed)
// WARNING: wipes all collections first. Never run against real data.
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('./config/env');
const { User, Business, EventCategory, Event, TicketType } = require('./models');

const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };

(async () => {
  await mongoose.connect(env.mongoUri);
  await Promise.all([User, Business, EventCategory, Event, TicketType, require('./models').Booking, require('./models').Notification].map((m) => m.deleteMany({})));

  const hash = (p) => bcrypt.hash(p, 12);
  const [admin, attendee, organiser, pending] = await User.create([
    { fullName: 'Platform Admin', email: 'admin@eventhub.lk', phone: '0112345678', role: 'admin', passwordHash: await hash('Admin@123') },
    { fullName: 'Nimali Perera', email: 'attendee@demo.com', phone: '0771234567', role: 'attendee', passwordHash: await hash('Demo@123') },
    { fullName: 'Dilshan Jayasuriya', email: 'business@demo.com', phone: '0773334455', role: 'organiser', passwordHash: await hash('Demo@123') },
    { fullName: 'Sathurshan Kumar', email: 'pending@demo.com', phone: '0775556677', role: 'organiser', passwordHash: await hash('Demo@123') },
  ]);

  const cats = await EventCategory.create([
    ['Music & Concerts', 'music'], ['Technology', 'tech'], ['Food & Drink', 'food'], ['Sports & Fitness', 'sports'],
    ['Arts & Culture', 'art'], ['Business', 'business'], ['Health & Wellness', 'wellness'], ['Festivals', 'festival'],
  ].map(([name, slug]) => ({ name, slug, description: `${name} events` })));
  const c = Object.fromEntries(cats.map((x) => [x.slug, x._id]));

  const biz = await Business.create({ owner: organiser._id, name: 'Lanka Live Productions', description: 'Full-service live event production company.', contactEmail: 'hello@lankalive.lk', contactNumber: '0773334455', address: '45 Galle Road, Colombo 03', logoUrl: '/images/logos/lanka-live.svg', status: 'approved' });
  await Business.create({ owner: pending._id, name: 'Northern Beats Collective', description: 'Jaffna-based collective promoting independent music.', contactEmail: 'team@northernbeats.lk', contactNumber: '0775556677', address: '12 Hospital Road, Jaffna', logoUrl: '/images/logos/northern-beats.svg', status: 'pending' });

  const mk = async (slug, title, cat, date, start, end, location, desc, featured, popular, tickets) => {
    const ev = await Event.create({ business: biz._id, category: c[cat], title, date, startTime: start, endTime: end, location, shortDescription: desc, description: desc, imageUrl: `/images/events/${slug}.svg`, status: 'published', featured, popular });
    await TicketType.create(tickets.map(([name, price, total]) => ({ event: ev._id, name, price, totalQuantity: total, availableQuantity: total })));
  };
  await mk('colombo-music-festival', 'Colombo Music Festival 2026', 'music', d(6), '17:00', '23:30', 'Galle Face Green, Colombo', 'Three stages, 25 artists and one unforgettable night by the sea.', true, true, [['General Admission', 4500, 800], ['VIP Lounge', 12000, 150]]);
  await mk('tech-summit-lanka', 'Tech Summit Lanka', 'tech', d(9), '09:00', '18:00', 'Shangri-La Ballroom, Colombo', 'A day of talks and demos for builders and founders.', true, true, [['Standard Pass', 6500, 500], ['Premium Pass', 14500, 100]]);
  await mk('street-food-carnival', 'Street Food Carnival', 'food', d(4), '11:00', '22:00', 'Kandy City Centre Grounds, Kandy', '60+ stalls serving island classics and fusion bites.', true, true, [['Entry Pass', 800, 2000]]);
  await mk('northern-city-run', 'Northern City Run 10K', 'sports', d(18), '05:30', '10:00', 'Jaffna Public Library Grounds, Jaffna', 'A scenic 10K, 5K and fun-run through Jaffna.', true, false, [['5K Fun Run', 1500, 600], ['10K Run', 2500, 800]]);
  await mk('contemporary-art-expo', 'Contemporary Art Expo', 'art', d(12), '10:00', '19:00', 'Barefoot Gallery, Colombo', 'Over 80 Sri Lankan artists exhibit new works.', false, true, [['Day Pass', 1200, 600]]);
  await mk('new-year-cultural-festival', 'New Year Cultural Festival', 'festival', d(20), '15:00', '22:00', 'Nallur Festival Grounds, Jaffna', 'Traditional music, dance, games and fireworks.', true, true, [['Individual Entry', 600, 3000]]);

  console.log('Seeded. Logins:\n  admin     admin@eventhub.lk / Admin@123\n  attendee  attendee@demo.com / Demo@123\n  business  business@demo.com / Demo@123 (approved)\n  pending   pending@demo.com / Demo@123');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
