import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from './components/PublicLayout';
import DashboardLayout from './components/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/public/Home';
import Explore from './pages/public/Explore';
import EventDetails from './pages/public/EventDetails';
import Login from './pages/public/Login';
import Register from './pages/public/Register';
import AdminLogin from './pages/public/AdminLogin';
import About from './pages/public/About';
import BusinessLanding from './pages/public/BusinessLanding';
import { BusinessLogin, BusinessRegister } from './pages/public/BusinessAuth';
import AttendeeShell from './components/AttendeeShell';
import Bookings from './pages/attendee/Bookings';
import BookingDetails from './pages/attendee/BookingDetails';
import AttendeeNotifications from './pages/attendee/Notifications';
import AttendeeProfile from './pages/attendee/Profile';
import BusinessSetup from './pages/business/Setup';
import OrganiserDashboard from './pages/business/Dashboard';
import MyEvents from './pages/business/Events';
import EventFormPage from './pages/business/EventFormPage';
import Tickets from './pages/business/Tickets';
import OrganiserBookings from './pages/business/Bookings';
import BusinessProfile from './pages/business/Profile';
import BusinessNotifications from './pages/business/Notifications';
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminBusinesses from './pages/admin/Businesses';
import AdminEvents from './pages/admin/Events';
import AdminCategories from './pages/admin/Categories';
import AdminBookings from './pages/admin/Bookings';
import AdminNotifications from './pages/admin/Notifications';
import { EmptyState } from './components/UI';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

const NotFound = () => (<div className="container section"><EmptyState icon={Compass} title="Page not found" text="The page you're looking for doesn't exist." action={<Link to="/" className="btn">Back to Home</Link>} /></div>);

export default function App() {
  return (
    <Routes>
      {/* Public website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/events" element={<Explore />} />
        <Route path="/events/:eventId" element={<EventDetails />} />
        <Route path="/about" element={<About />} />
        <Route path="/business" element={<BusinessLanding />} />

        {/* Attendee area: same navbar + footer as the public site (no separate dashboard) */}
        <Route path="/attendee" element={<ProtectedRoute role="attendee" />}>
          <Route index element={<Navigate to="bookings" replace />} />
          <Route path="dashboard" element={<Navigate to="/" replace />} />
          <Route element={<AttendeeShell />}>
            <Route path="bookings" element={<Bookings />} />
            <Route path="bookings/:bookingId" element={<BookingDetails />} />
            <Route path="notifications" element={<AttendeeNotifications />} />
            <Route path="profile" element={<AttendeeProfile />} />
          </Route>
        </Route>
      </Route>
      {/* Auth pages (no navbar) */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/business/login" element={<BusinessLogin />} />
      <Route path="/business/register" element={<BusinessRegister />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Business organiser */}
      <Route path="/business" element={<ProtectedRoute role="organiser" />}>
        <Route element={<DashboardLayout role="organiser" />}>
          <Route path="setup" element={<BusinessSetup />} />
          <Route path="dashboard" element={<OrganiserDashboard />} />
          <Route path="events" element={<MyEvents />} />
          <Route path="events/create" element={<EventFormPage />} />
          <Route path="events/:eventId/edit" element={<EventFormPage />} />
          <Route path="events/:eventId/tickets" element={<Tickets />} />
          <Route path="bookings" element={<OrganiserBookings />} />
          <Route path="profile" element={<BusinessProfile />} />
          <Route path="notifications" element={<BusinessNotifications />} />
        </Route>
      </Route>

      {/* Admin */}
      <Route path="/admin" element={<ProtectedRoute role="admin" />}>
        <Route element={<DashboardLayout role="admin" />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="businesses" element={<AdminBusinesses />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="notifications" element={<AdminNotifications />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
