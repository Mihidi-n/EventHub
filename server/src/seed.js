// =============================================================================
// DEMO DATA for the EventHub database.
//   Run it:   npm run seed                        (inside the server folder)
//   Docker:   docker compose exec server npm run seed
//
// WARNING: this ERASES every collection first and then re-creates the demo data.
// Never run it against data you want to keep.
//
// It mirrors the sample data used by the frontend in mock mode
// (client/src/mock/seed.js), so the website looks the same in both modes.
// Dates are relative to the day you run it, so events are always upcoming.
// =============================================================================
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('./config/env');
const { User, Business, EventCategory, Event, TicketType, Booking, Notification } = require('./models');

// ---------- small helpers ----------
const oid = () => new mongoose.Types.ObjectId();
const pad = (n) => String(n).padStart(2, '0');
const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const daysLeft = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate(); };
const inMonth = (n) => iso(Math.min(n, daysLeft())); // always inside the current month
const ago = (hours) => new Date(Date.now() - hours * 3600e3);

// ---------- the demo data ----------
// [key, fullName, email, phone, role, status, password, hoursAgoCreated]
const USERS = [
  ['admin', 'Platform Admin', 'admin@eventhub.lk', '0112345678', 'admin', 'active', 'Admin@123', 5000],
  ['att1', 'Nimali Perera', 'attendee@demo.com', '0771234567', 'attendee', 'active', 'Demo@123', 900],
  ['att2', 'Kasun Fernando', 'kasun@mail.com', '0712223344', 'attendee', 'active', 'Demo@123', 700],
  ['att3', 'Thivya Rajan', 'thivya@mail.com', '0765558899', 'attendee', 'active', 'Demo@123', 300],
  ['att4', 'Amal Silva', 'amal@mail.com', '0701112233', 'attendee', 'inactive', 'Demo@123', 200],
  ['org1', 'Dilshan Jayasuriya', 'business@demo.com', '0773334455', 'organiser', 'active', 'Demo@123', 1500],
  ['org2', 'Sathurshan Kumar', 'pending@demo.com', '0775556677', 'organiser', 'active', 'Demo@123', 120],
  ['org3', 'Ishara Weerasinghe', 'food@demo.com', '0779998877', 'organiser', 'active', 'Demo@123', 1200],
];

// [key, ownerKey, name, description, contactEmail, contactNumber, address, logoUrl, status, hoursAgoSubmitted]
const BUSINESSES = [
  ['b1', 'org1', 'Lanka Live Productions', 'Full-service live event production company delivering concerts, festivals and corporate summits across Sri Lanka.', 'hello@lankalive.lk', '0773334455', '45 Galle Road, Colombo 03', '/images/logos/lanka-live.svg', 'approved', 1400],
  ['b2', 'org2', 'Northern Beats Collective', 'A Jaffna-based collective promoting independent music and cultural showcases.', 'team@northernbeats.lk', '0775556677', '12 Hospital Road, Jaffna', '/images/logos/northern-beats.svg', 'pending', 30],
  ['b3', 'org3', 'Island Food Co.', 'Street food festivals, chef-led masterclasses and culinary pop-ups.', 'events@islandfood.lk', '0779998877', '8 Temple Street, Kandy', '/images/logos/island-food.svg', 'approved', 1100],
];

// [slug, name, description]  (the slug decides the icon/image on the frontend, never change it)
const CATEGORIES = [
  ['music', 'Music & Concerts', 'Live gigs, festivals and DJ nights'],
  ['tech', 'Technology', 'Summits, hackathons and bootcamps'],
  ['food', 'Food & Drink', 'Festivals, tastings and masterclasses'],
  ['sports', 'Sports & Fitness', 'Runs, tournaments and carnivals'],
  ['art', 'Arts & Culture', 'Exhibitions, theatre and workshops'],
  ['business', 'Business', 'Conferences, networking and forums'],
  ['wellness', 'Health & Wellness', 'Retreats, yoga and mindfulness'],
  ['festival', 'Festivals', 'Cultural and community celebrations'],
];

// [slug, title, categorySlug, businessKey, date, start, end, location, short description, featured, popular, status,
//  tickets: [[name, price, total, alreadySold]]]
const EVENTS = [
  ['colombo-music-festival', 'Colombo Music Festival 2026', 'music', 'b1', inMonth(6), '17:00', '23:30', 'Galle Face Green, Colombo', 'Three stages, 25 artists and one unforgettable night by the sea.', true, true, 'published', [['General Admission', 4500, 800, 512], ['VIP Lounge', 12000, 150, 118], ['Early Bird', 3500, 200, 200]]],
  ['tech-summit-lanka', 'Tech Summit Lanka', 'tech', 'b1', inMonth(9), '09:00', '18:00', 'Shangri-La Ballroom, Colombo', "South Asia's builders, founders and engineers under one roof for a day of talks and demos.", true, true, 'published', [['Standard Pass', 6500, 500, 230], ['Premium Pass + Workshop', 14500, 100, 41]]],
  ['street-food-carnival', 'Street Food Carnival', 'food', 'b3', inMonth(4), '11:00', '22:00', 'Kandy City Centre Grounds, Kandy', '60+ stalls serving island classics, fusion bites and sweet treats.', true, true, 'published', [['Entry Pass', 800, 2000, 1240], ['Tasting Pass (10 tokens)', 3000, 500, 210]]],
  ['northern-city-run', 'Northern City Run 10K', 'sports', 'b1', iso(18), '05:30', '10:00', 'Jaffna Public Library Grounds, Jaffna', 'A scenic 10K, 5K and fun-run through the heart of Jaffna.', true, false, 'published', [['5K Fun Run', 1500, 600, 280], ['10K Run', 2500, 800, 395]]],
  ['contemporary-art-expo', 'Contemporary Art Expo', 'art', 'b1', inMonth(12), '10:00', '19:00', 'Barefoot Gallery, Colombo', 'Over 80 emerging and established Sri Lankan artists exhibit new works.', false, true, 'published', [['Day Pass', 1200, 600, 150]]],
  ['startup-founders-forum', 'Startup Founders Forum', 'business', 'b1', iso(24), '13:00', '19:00', 'Colombo Innovation Hub, Colombo', 'Pitches, investor panels and networking for early-stage founders.', false, false, 'published', [['Founder Ticket', 5000, 250, 88], ['Investor Ticket', 9000, 60, 22]]],
  ['sunrise-wellness-retreat', 'Sunrise Wellness Retreat', 'wellness', 'b3', iso(30), '05:00', '12:00', 'Unawatuna Beach, Galle', 'Sunrise yoga, guided meditation and a healthy brunch by the ocean.', false, true, 'published', [['Retreat Pass', 7500, 80, 64]]],
  ['new-year-cultural-festival', 'New Year Cultural Festival', 'festival', 'b1', inMonth(20), '15:00', '22:00', 'Nallur Festival Grounds, Jaffna', 'Traditional music, dance, games and fireworks to welcome the new season.', true, true, 'published', [['Family Entry (4 pax)', 2000, 500, 240], ['Individual Entry', 600, 3000, 1180]]],
  // fully SOLD OUT on purpose, so the "Sold out" badge and button can be seen
  ['jazz-under-the-stars', 'Jazz Under the Stars', 'music', 'b1', iso(14), '19:00', '22:30', 'Kandy Lake Amphitheatre, Kandy', 'An intimate open-air jazz evening with candlelight and lakeside views.', false, true, 'published', [['Garden Seat', 3000, 200, 200], ['Front Row VIP', 8000, 30, 30]]],
  ['ai-data-bootcamp', 'AI & Data Science Bootcamp', 'tech', 'b1', iso(40), '09:00', '17:00', 'University of Jaffna, Jaffna', 'Two-day hands-on bootcamp: Python, ML pipelines and real datasets.', false, false, 'published', [['Student', 2500, 150, 70], ['Professional', 7500, 80, 25]]],
  ['beach-cricket-carnival', 'Beach Cricket Carnival', 'sports', 'b1', iso(33), '08:00', '18:00', 'Negombo Beach, Negombo', 'Team-based beach cricket, music and food stalls all day.', false, false, 'cancelled', [['Team Entry', 10000, 32, 9]]],
  ['culinary-masterclass', "Chef's Table Masterclass", 'food', 'b3', iso(21), '16:00', '20:00', 'Cinnamon Kitchen Studio, Colombo', 'Cook a 4-course menu alongside award-winning island chefs.', false, true, 'published', [['Masterclass Seat', 9500, 40, 35]]],
  ['photography-walk', 'Golden Hour Photography Walk', 'art', 'b1', iso(-20), '16:00', '19:00', 'Galle Fort, Galle', 'Guided sunset photo walk with pro photographers.', false, false, 'completed', [['Walk Ticket', 2000, 40, 38]]],
  ['startup-pitch-night', 'Startup Pitch Night (draft)', 'business', 'b1', iso(50), '18:00', '21:00', 'Colombo Innovation Hub, Colombo', 'Ten startups, one stage, live audience voting.', false, false, 'draft', []],
];
const LONG_TEXT = '\n\nJoin us for an experience designed for everyone. Doors open one hour before the start time. Please carry a printed or digital copy of your booking reference. Children under 5 enter free where applicable, and all attendees are subject to venue safety checks.';

// [ref, attendeeKey, eventSlug, ticketIndex, quantity, status, hoursAgo]
const BOOKINGS = [
  ['EH-7KQ2M9', 'att1', 'colombo-music-festival', 0, 2, 'confirmed', 60],
  ['EH-3XD8PL', 'att1', 'street-food-carnival', 1, 1, 'confirmed', 40],
  ['EH-9RT4HW', 'att1', 'jazz-under-the-stars', 0, 2, 'cancelled', 200],
  ['EH-5BN1ZC', 'att1', 'photography-walk', 0, 1, 'confirmed', 900],
  ['EH-2LM6VA', 'att2', 'colombo-music-festival', 1, 2, 'confirmed', 30],
  ['EH-8CF3JD', 'att3', 'tech-summit-lanka', 0, 3, 'confirmed', 20],
  ['EH-4HG7SY', 'att2', 'new-year-cultural-festival', 0, 1, 'pending', 3],
  ['EH-6PW5EK', 'att3', 'culinary-masterclass', 0, 2, 'confirmed', 10],
];

// [recipientKey, title, message, type, isRead, bookingRef|null, eventSlug|null, hoursAgo]
const NOTIFICATIONS = [
  ['att1', 'Booking confirmed', 'Your booking EH-7KQ2M9 for Colombo Music Festival 2026 is confirmed.', 'booking', false, 'EH-7KQ2M9', 'colombo-music-festival', 60],
  ['att1', 'Booking confirmed', 'Your booking EH-3XD8PL for Street Food Carnival is confirmed.', 'booking', false, 'EH-3XD8PL', 'street-food-carnival', 40],
  ['att1', 'Booking cancelled', 'Your booking EH-9RT4HW for Jazz Under the Stars was cancelled.', 'booking', true, 'EH-9RT4HW', 'jazz-under-the-stars', 190],
  ['att1', 'Event update', 'Beach Cricket Carnival has been cancelled by the organiser.', 'event', true, null, 'beach-cricket-carnival', 100],
  ['org1', 'New booking', 'Nimali Perera booked 2 x General Admission for Colombo Music Festival 2026.', 'booking', false, 'EH-7KQ2M9', 'colombo-music-festival', 60],
  ['org1', 'New booking', 'Thivya Rajan booked 3 x Standard Pass for Tech Summit Lanka.', 'booking', false, 'EH-8CF3JD', 'tech-summit-lanka', 20],
  ['org1', 'Booking cancelled', 'A booking for Jazz Under the Stars was cancelled.', 'booking', true, 'EH-9RT4HW', 'jazz-under-the-stars', 190],
  ['org1', 'Business approved', 'Congratulations! Lanka Live Productions is approved. You can now publish events.', 'business', true, null, null, 1300],
  ['org3', 'New booking', 'Thivya Rajan booked 2 x Masterclass Seat for Chef\'s Table Masterclass.', 'booking', false, 'EH-6PW5EK', 'culinary-masterclass', 10],
  ['admin', 'New business submission', 'Northern Beats Collective submitted a profile for approval.', 'business', false, null, null, 30],
  ['admin', 'New user registered', 'Thivya Rajan created an attendee account.', 'system', true, null, null, 300],
];

// ---------- build every row (no database needed) ----------
async function build() {
  // check every row against the Mongoose schema before it is saved (catches typos early)
  const pending = [];
  const check = (Model, row) => {
    pending.push(new Model(row).validate().catch((err) => { throw new Error(`${Model.modelName} seed row is invalid: ${err.message}`); }));
    return row;
  };

  const hashes = {}; // hash each distinct password once (bcrypt is slow on purpose)
  for (const pw of new Set(USERS.map((u) => u[6]))) hashes[pw] = await bcrypt.hash(pw, 12);

  const users = {}; const userRows = USERS.map(([key, fullName, email, phone, role, status, pw, h]) => {
    const row = { _id: oid(), fullName, email, phone, passwordHash: hashes[pw], role, status, createdAt: ago(h), updatedAt: ago(h), __v: 0 };
    users[key] = row._id; return check(User, row);
  });

  const businesses = {}; const businessRows = BUSINESSES.map(([key, owner, name, description, contactEmail, contactNumber, address, logoUrl, status, h]) => {
    const row = { _id: oid(), owner: users[owner], name, description, contactEmail, contactNumber, address, logoUrl, status, rejectionReason: '', submittedAt: ago(h), createdAt: ago(h), updatedAt: ago(h), __v: 0 };
    businesses[key] = row._id; return check(Business, row);
  });

  const categories = {}; const categoryRows = CATEGORIES.map(([slug, name, description]) => {
    const row = { _id: oid(), name, slug, description, isActive: true, createdAt: ago(5000), updatedAt: ago(5000), __v: 0 };
    categories[slug] = row._id; return check(EventCategory, row);
  });

  const events = {}; const tickets = {}; const eventRows = []; const ticketRows = [];
  EVENTS.forEach(([slug, title, cat, biz, date, startTime, endTime, location, short, featured, popular, status, tix], i) => {
    const created = ago(800 - i * 40);
    const ev = { _id: oid(), business: businesses[biz], category: categories[cat], title, shortDescription: short, description: short + LONG_TEXT, date, startTime, endTime, location,
      imageUrl: `/images/events/${slug === 'startup-pitch-night' ? 'startup-founders-forum' : slug}.svg`, status, featured, popular, createdAt: created, updatedAt: created, __v: 0 };
    events[slug] = ev; eventRows.push(check(Event, ev));
    tickets[slug] = tix.map(([name, price, totalQuantity, sold]) => {
      const t = { _id: oid(), event: ev._id, name, description: '', price, totalQuantity, availableQuantity: totalQuantity - sold, isActive: true, createdAt: created, updatedAt: created, __v: 0 };
      ticketRows.push(check(TicketType, t)); return t;
    });
  });

  const bookings = {}; const bookingRows = BOOKINGS.map(([reference, attendee, slug, ti, quantity, status, h]) => {
    const t = tickets[slug][ti];
    const row = { _id: oid(), reference, attendee: users[attendee], event: events[slug]._id, ticketType: t._id, quantity, totalAmount: t.price * quantity, status, paymentStatus: 'simulated-paid', createdAt: ago(h), updatedAt: ago(h), __v: 0 };
    bookings[reference] = row._id; return check(Booking, row);
  });

  const notificationRows = NOTIFICATIONS.map(([recipient, title, message, type, isRead, ref, slug, h]) => check(Notification, {
    _id: oid(), recipient: users[recipient], title, message, type, isRead, relatedBooking: ref ? bookings[ref] : undefined, relatedEvent: slug ? events[slug]._id : undefined,
    createdAt: ago(h), updatedAt: ago(h), __v: 0 }));

  await Promise.all(pending);
  return { userRows, businessRows, categoryRows, eventRows, ticketRows, bookingRows, notificationRows };
}

// ---------- wipe and fill the database ----------
async function run() {
  const data = await build(); // build + validate first, so a typo never leaves the database half-empty
  await mongoose.connect(env.mongoUri);
  const models = [User, Business, EventCategory, Event, TicketType, Booking, Notification];
  await Promise.all(models.map((m) => m.deleteMany({})));
  await Promise.all(models.map((m) => m.init())); // make sure the indexes exist (unique email, text search...)

  const put = (Model, rows) => Model.collection.insertMany(rows);
  await put(User, data.userRows); await put(Business, data.businessRows); await put(EventCategory, data.categoryRows);
  await put(Event, data.eventRows); await put(TicketType, data.ticketRows);
  await put(Booking, data.bookingRows); await put(Notification, data.notificationRows);

  console.log(`Seeded: ${data.userRows.length} users, ${data.businessRows.length} businesses, ${data.categoryRows.length} categories, ${data.eventRows.length} events, ${data.ticketRows.length} ticket types, ${data.bookingRows.length} bookings, ${data.notificationRows.length} notifications.`);
  console.log('Logins:\n  admin     admin@eventhub.lk   / Admin@123   (log in at /admin/login)\n  attendee  attendee@demo.com   / Demo@123\n  business  business@demo.com   / Demo@123   (approved)\n  pending   pending@demo.com    / Demo@123   (waiting for approval)');
  await mongoose.disconnect();
}

if (require.main === module) run().catch((e) => { console.error(e); process.exit(1); });
module.exports = { build };