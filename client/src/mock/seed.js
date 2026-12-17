// ---------------------------------------------------------------------------
// SAMPLE DATA used when VITE_USE_MOCK=true. It mirrors the shape of the real
// MongoDB documents (see docs/DATABASE.md). Delete/ignore once the API is live.
// NOTE: plain-text passwords exist ONLY here, for demo logins. The real backend hashes passwords.
// ---------------------------------------------------------------------------
const pad = (n) => String(n).padStart(2, '0');
const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const daysLeft = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate(); };
const inMonth = (n) => iso(Math.min(n, daysLeft()));
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();

export function buildSeed() {
  const users = [
    { _id: 'u_admin', fullName: 'Platform Admin', email: 'admin@eventhub.lk', phone: '0112345678', role: 'admin', status: 'active', password: 'Admin@123', createdAt: ago(5000) },
    { _id: 'u_att1', fullName: 'Nimali Perera', email: 'attendee@demo.com', phone: '0771234567', role: 'attendee', status: 'active', password: 'Demo@123', createdAt: ago(900) },
    { _id: 'u_att2', fullName: 'Kasun Fernando', email: 'kasun@mail.com', phone: '0712223344', role: 'attendee', status: 'active', password: 'Demo@123', createdAt: ago(700) },
    { _id: 'u_att3', fullName: 'Thivya Rajan', email: 'thivya@mail.com', phone: '0765558899', role: 'attendee', status: 'active', password: 'Demo@123', createdAt: ago(300) },
    { _id: 'u_att4', fullName: 'Amal Silva', email: 'amal@mail.com', phone: '0701112233', role: 'attendee', status: 'inactive', password: 'Demo@123', createdAt: ago(200) },
    { _id: 'u_org1', fullName: 'Dilshan Jayasuriya', email: 'business@demo.com', phone: '0773334455', role: 'organiser', status: 'active', password: 'Demo@123', createdAt: ago(1500) },
    { _id: 'u_org2', fullName: 'Sathurshan Kumar', email: 'pending@demo.com', phone: '0775556677', role: 'organiser', status: 'active', password: 'Demo@123', createdAt: ago(120) },
    { _id: 'u_org3', fullName: 'Ishara Weerasinghe', email: 'food@demo.com', phone: '0779998877', role: 'organiser', status: 'active', password: 'Demo@123', createdAt: ago(1200) },
  ];
  const businesses = [
    { _id: 'b1', owner: 'u_org1', name: 'Lanka Live Productions', description: 'Full-service live event production company delivering concerts, festivals and corporate summits across Sri Lanka.', contactEmail: 'hello@lankalive.lk', contactNumber: '0773334455', address: '45 Galle Road, Colombo 03', logoUrl: '/images/logos/lanka-live.svg', status: 'approved', rejectionReason: '', submittedAt: ago(1400) },
    { _id: 'b2', owner: 'u_org2', name: 'Northern Beats Collective', description: 'A Jaffna-based collective promoting independent music and cultural showcases.', contactEmail: 'team@northernbeats.lk', contactNumber: '0775556677', address: '12 Hospital Road, Jaffna', logoUrl: '/images/logos/northern-beats.svg', status: 'pending', rejectionReason: '', submittedAt: ago(30) },
    { _id: 'b3', owner: 'u_org3', name: 'Island Food Co.', description: 'Street food festivals, chef-led masterclasses and culinary pop-ups.', contactEmail: 'events@islandfood.lk', contactNumber: '0779998877', address: '8 Temple Street, Kandy', logoUrl: '/images/logos/island-food.svg', status: 'approved', rejectionReason: '', submittedAt: ago(1100) },
  ];
  const categories = [
    { _id: 'c_music', name: 'Music & Concerts', slug: 'music', description: 'Live gigs, festivals and DJ nights', isActive: true },
    { _id: 'c_tech', name: 'Technology', slug: 'tech', description: 'Summits, hackathons and bootcamps', isActive: true },
    { _id: 'c_food', name: 'Food & Drink', slug: 'food', description: 'Festivals, tastings and masterclasses', isActive: true },
    { _id: 'c_sports', name: 'Sports & Fitness', slug: 'sports', description: 'Runs, tournaments and carnivals', isActive: true },
    { _id: 'c_art', name: 'Arts & Culture', slug: 'art', description: 'Exhibitions, theatre and workshops', isActive: true },
    { _id: 'c_business', name: 'Business', slug: 'business', description: 'Conferences, networking and forums', isActive: true },
    { _id: 'c_wellness', name: 'Health & Wellness', slug: 'wellness', description: 'Retreats, yoga and mindfulness', isActive: true },
    { _id: 'c_festival', name: 'Festivals', slug: 'festival', description: 'Cultural and community celebrations', isActive: true },
  ];
  // [slug, title, categoryId, businessId, date, start, end, location, shortDesc, featured, popular, status, tickets[[name,price,total,sold]]]
  const E = [
    ['colombo-music-festival', 'Colombo Music Festival 2026', 'c_music', 'b1', inMonth(6), '17:00', '23:30', 'Galle Face Green, Colombo', 'Three stages, 25 artists and one unforgettable night by the sea.', 1, 1, 'published', [['General Admission', 4500, 800, 512], ['VIP Lounge', 12000, 150, 118], ['Early Bird', 3500, 200, 200]]],
    ['tech-summit-lanka', 'Tech Summit Lanka', 'c_tech', 'b1', inMonth(9), '09:00', '18:00', 'Shangri-La Ballroom, Colombo', 'South Asia\'s builders, founders and engineers under one roof for a day of talks and demos.', 1, 1, 'published', [['Standard Pass', 6500, 500, 230], ['Premium Pass + Workshop', 14500, 100, 41]]],
    ['street-food-carnival', 'Street Food Carnival', 'c_food', 'b3', inMonth(4), '11:00', '22:00', 'Kandy City Centre Grounds, Kandy', '60+ stalls serving island classics, fusion bites and sweet treats.', 1, 1, 'published', [['Entry Pass', 800, 2000, 1240], ['Tasting Pass (10 tokens)', 3000, 500, 210]]],
    ['northern-city-run', 'Northern City Run 10K', 'c_sports', 'b1', iso(18), '05:30', '10:00', 'Jaffna Public Library Grounds, Jaffna', 'A scenic 10K, 5K and fun-run through the heart of Jaffna.', 1, 0, 'published', [['5K Fun Run', 1500, 600, 280], ['10K Run', 2500, 800, 395]]],
    ['contemporary-art-expo', 'Contemporary Art Expo', 'c_art', 'b1', inMonth(12), '10:00', '19:00', 'Barefoot Gallery, Colombo', 'Over 80 emerging and established Sri Lankan artists exhibit new works.', 0, 1, 'published', [['Day Pass', 1200, 600, 150]]],
    ['startup-founders-forum', 'Startup Founders Forum', 'c_business', 'b1', iso(24), '13:00', '19:00', 'Colombo Innovation Hub, Colombo', 'Pitches, investor panels and networking for early-stage founders.', 0, 0, 'published', [['Founder Ticket', 5000, 250, 88], ['Investor Ticket', 9000, 60, 22]]],
    ['sunrise-wellness-retreat', 'Sunrise Wellness Retreat', 'c_wellness', 'b3', iso(30), '05:00', '12:00', 'Unawatuna Beach, Galle', 'Sunrise yoga, guided meditation and a healthy brunch by the ocean.', 0, 1, 'published', [['Retreat Pass', 7500, 80, 64]]],
    ['new-year-cultural-festival', 'New Year Cultural Festival', 'c_festival', 'b1', inMonth(20), '15:00', '22:00', 'Nallur Festival Grounds, Jaffna', 'Traditional music, dance, games and fireworks to welcome the new season.', 1, 1, 'published', [['Family Entry (4 pax)', 2000, 500, 240], ['Individual Entry', 600, 3000, 1180]]],
    ['jazz-under-the-stars', 'Jazz Under the Stars', 'c_music', 'b1', iso(14), '19:00', '22:30', 'Kandy Lake Amphitheatre, Kandy', 'An intimate open-air jazz evening with candlelight and lakeside views.', 0, 1, 'published', [['Garden Seat', 3000, 200, 200], ['Front Row VIP', 8000, 30, 30]]],
    ['ai-data-bootcamp', 'AI & Data Science Bootcamp', 'c_tech', 'b1', iso(40), '09:00', '17:00', 'University of Jaffna, Jaffna', 'Two-day hands-on bootcamp: Python, ML pipelines and real datasets.', 0, 0, 'published', [['Student', 2500, 150, 70], ['Professional', 7500, 80, 25]]],
    ['beach-cricket-carnival', 'Beach Cricket Carnival', 'c_sports', 'b1', iso(33), '08:00', '18:00', 'Negombo Beach, Negombo', 'Team-based beach cricket, music and food stalls all day.', 0, 0, 'cancelled', [['Team Entry', 10000, 32, 9]]],
    ['culinary-masterclass', 'Chef\'s Table Masterclass', 'c_food', 'b3', iso(21), '16:00', '20:00', 'Cinnamon Kitchen Studio, Colombo', 'Cook a 4-course menu alongside award-winning island chefs.', 0, 1, 'published', [['Masterclass Seat', 9500, 40, 35]]],
    ['photography-walk', 'Golden Hour Photography Walk', 'c_art', 'b1', iso(-20), '16:00', '19:00', 'Galle Fort, Galle', 'Guided sunset photo walk with pro photographers.', 0, 0, 'completed', [['Walk Ticket', 2000, 40, 38]]],
    ['startup-pitch-night', 'Startup Pitch Night (draft)', 'c_business', 'b1', iso(50), '18:00', '21:00', 'Colombo Innovation Hub, Colombo', 'Ten startups, one stage, live audience voting.', 0, 0, 'draft', []],
  ];
  const events = [], tickets = [];
  E.forEach((e, i) => {
    const id = 'e' + (i + 1);
    events.push({ _id: id, slug: e[0], title: e[1], category: e[2], business: e[3], date: e[4], startTime: e[5], endTime: e[6], location: e[7], shortDescription: e[8],
      description: e[8] + '\n\nJoin us for an experience designed for everyone. Doors open one hour before the start time. Please carry a printed or digital copy of your booking reference. Children under 5 enter free where applicable, and all attendees are subject to venue safety checks.\n\nThis is sample content - replace it with real event descriptions once the Event API is connected.',
      imageUrl: `/images/events/${e[0] === 'startup-pitch-night' ? 'startup-founders-forum' : e[0]}.svg`, featured: !!e[9], popular: !!e[10], status: e[11], createdAt: ago(800 - i * 40) });
    e[12].forEach((t, j) => tickets.push({ _id: `t${i + 1}_${j + 1}`, event: id, name: t[0], description: '', price: t[1], totalQuantity: t[2], availableQuantity: t[2] - t[3], isActive: true }));
  });
  const ref = (s) => 'EH-' + s;
  const bookings = [
    { _id: 'bk1', reference: ref('7KQ2M9'), attendee: 'u_att1', event: 'e1', ticketType: 't1_1', quantity: 2, totalAmount: 9000, status: 'confirmed', createdAt: ago(60) },
    { _id: 'bk2', reference: ref('3XD8PL'), attendee: 'u_att1', event: 'e3', ticketType: 't3_2', quantity: 1, totalAmount: 3000, status: 'confirmed', createdAt: ago(40) },
    { _id: 'bk3', reference: ref('9RT4HW'), attendee: 'u_att1', event: 'e9', ticketType: 't9_1', quantity: 2, totalAmount: 6000, status: 'cancelled', createdAt: ago(200) },
    { _id: 'bk4', reference: ref('5BN1ZC'), attendee: 'u_att1', event: 'e13', ticketType: 't13_1', quantity: 1, totalAmount: 2000, status: 'confirmed', createdAt: ago(900) },
    { _id: 'bk5', reference: ref('2LM6VA'), attendee: 'u_att2', event: 'e1', ticketType: 't1_2', quantity: 2, totalAmount: 24000, status: 'confirmed', createdAt: ago(30) },
    { _id: 'bk6', reference: ref('8CF3JD'), attendee: 'u_att3', event: 'e2', ticketType: 't2_1', quantity: 3, totalAmount: 19500, status: 'confirmed', createdAt: ago(20) },
    { _id: 'bk7', reference: ref('4HG7SY'), attendee: 'u_att2', event: 'e8', ticketType: 't8_1', quantity: 1, totalAmount: 2000, status: 'pending', createdAt: ago(3) },
    { _id: 'bk8', reference: ref('6PW5EK'), attendee: 'u_att3', event: 'e12', ticketType: 't12_1', quantity: 2, totalAmount: 19000, status: 'confirmed', createdAt: ago(10) },
  ];
  const notifications = [
    { _id: 'n1', recipient: 'u_att1', title: 'Booking confirmed', message: 'Your booking EH-7KQ2M9 for Colombo Music Festival 2026 is confirmed.', type: 'booking', isRead: false, relatedBooking: 'bk1', relatedEvent: 'e1', createdAt: ago(60) },
    { _id: 'n2', recipient: 'u_att1', title: 'Booking confirmed', message: 'Your booking EH-3XD8PL for Street Food Carnival is confirmed.', type: 'booking', isRead: false, relatedBooking: 'bk2', relatedEvent: 'e3', createdAt: ago(40) },
    { _id: 'n3', recipient: 'u_att1', title: 'Booking cancelled', message: 'Your booking EH-9RT4HW for Jazz Under the Stars was cancelled.', type: 'booking', isRead: true, relatedBooking: 'bk3', relatedEvent: 'e9', createdAt: ago(190) },
    { _id: 'n4', recipient: 'u_att1', title: 'Event update', message: 'Beach Cricket Carnival has been cancelled by the organiser.', type: 'event', isRead: true, relatedEvent: 'e11', createdAt: ago(100) },
    { _id: 'n5', recipient: 'u_org1', title: 'New booking', message: 'Nimali Perera booked 2 x General Admission for Colombo Music Festival 2026.', type: 'booking', isRead: false, relatedBooking: 'bk1', relatedEvent: 'e1', createdAt: ago(60) },
    { _id: 'n6', recipient: 'u_org1', title: 'Booking cancelled', message: 'A booking for Jazz Under the Stars was cancelled.', type: 'booking', isRead: true, relatedBooking: 'bk3', relatedEvent: 'e9', createdAt: ago(190) },
    { _id: 'n7', recipient: 'u_org1', title: 'Business approved', message: 'Congratulations! Lanka Live Productions is approved. You can now publish events.', type: 'business', isRead: true, createdAt: ago(1300) },
    { _id: 'n8', recipient: 'u_admin', title: 'New business submission', message: 'Northern Beats Collective submitted a profile for approval.', type: 'business', isRead: false, createdAt: ago(30) },
    { _id: 'n9', recipient: 'u_admin', title: 'New user registered', message: 'Thivya Rajan created an attendee account.', type: 'system', isRead: true, createdAt: ago(300) },
  ];
  return { users, businesses, categories, events, tickets, bookings, notifications };
}
