import { Outlet } from 'react-router-dom';

// Attendee pages (profile, bookings, notifications) live inside the normal public site layout
// (navbar + footer) - there is no separate attendee dashboard.
export default function AttendeeShell() {
  return <div className="container attendee-shell"><Outlet /></div>;
}
