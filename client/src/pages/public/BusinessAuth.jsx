import { Link } from 'react-router-dom';
import AuthShell from '../../components/AuthShell';
import LoginForm from '../../components/LoginForm';
import { RegisterForm } from './Register';

const side = { title: 'Host events that people remember.', text: 'Publish events, sell tickets and track bookings with EventHub for Business.' };
const img = '/images/cta-business.svg';

export function BusinessRegister() {
  return (<AuthShell title="Business sign up" subtitle="Create your business organiser account. You'll set up your business profile next." side={side} image={img} backTo="/business" backLabel="Back to EventHub for Business">
    <RegisterForm mode="business" />
    <p className="muted" style={{ fontSize: '.9rem' }}>Already have a business account? <Link to="/business/login" style={{ color: 'var(--violet)', fontWeight: 700 }}>Business Login</Link></p></AuthShell>);
}
export function BusinessLogin() {
  return (<AuthShell title="Business login" subtitle="Log in to manage your events, tickets and bookings." side={side} image={img} backTo="/business" backLabel="Back to EventHub for Business">
    <LoginForm portal="business" links={<><Link to="/business/register" style={{ color: 'var(--violet)', fontWeight: 700 }}>Business Sign Up</Link><Link to="/" className="muted">Back to EventHub</Link></>} /></AuthShell>);
}
