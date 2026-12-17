import { Link } from 'react-router-dom';
import AuthShell from '../../components/AuthShell';
import LoginForm from '../../components/LoginForm';

export default function Login() {
  return (<AuthShell title="Welcome back" subtitle="Log in to book tickets and manage your bookings." side={{ title: 'Your next unforgettable night starts here.', text: 'Book tickets to concerts, festivals, summits and more.' }}>
    <LoginForm portal="attendee" links={<><Link to="/register" style={{ color: 'var(--violet)', fontWeight: 700 }}>Create Attendee Account</Link><Link to="/business/login" className="muted">Hosting events? Business login &rarr;</Link></>} /></AuthShell>);
}
