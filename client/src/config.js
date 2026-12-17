// Central frontend config. Flip VITE_USE_MOCK in client/.env to switch between sample data and the real API.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
export const API_URL = import.meta.env.VITE_API_URL || '/api';
export const CURRENCY = 'LKR';
export const TOKEN_KEY = 'eventhub_token';
export const USER_KEY = 'eventhub_user';

// Deals are static content for now (spec: only show if an agreed deals source exists).
// Replace with an API/DB source later if the group decides to implement deals.
export const DEALS = [
  { id: 'd1', title: 'Early Bird Weekend', off: '20% OFF', text: 'On selected festival tickets booked this week.', code: 'EARLY20', image: '/images/events/colombo-music-festival.svg' },
  { id: 'd2', title: 'Foodie Duo Pass', off: '2 for 1', text: 'Bring a friend to select food & culinary events.', code: 'FOODIE2', image: '/images/events/street-food-carnival.svg' },
  { id: 'd3', title: 'Student Saver', off: '15% OFF', text: 'Valid student ID required at the venue.', code: 'STUDENT15', image: '/images/events/tech-summit-lanka.svg' },
];

// Shown on every Event Details page under "Booking policy". Edit freely (first 2 lines show, the rest sit behind "See more").
export const BOOKING_POLICY = [
  'Your booking is confirmed instantly and you receive a booking reference (e.g. EH-7KQ2M9). Show it at the venue entrance.',
  'You can book up to 10 tickets per booking. Ticket availability is updated live, so a ticket type may sell out while you are viewing it.',
  'Bookings can be cancelled from My Bookings any time before the event date. Cancelled tickets are returned to the pool.',
  'If the organiser cancels an event, you will be notified and your booking will be marked as cancelled.',
  'Tickets are non-transferable. The organiser may refuse entry for unsafe behaviour or if the booking reference cannot be verified.',
  'Event details (time, venue, line-up) may change. Check your notifications for updates from the organiser.',
  'Payments on this site are simulated for demonstration. Never enter real card details.',
];
