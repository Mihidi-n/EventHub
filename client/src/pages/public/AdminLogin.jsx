import AuthShell from '../../components/AuthShell';
import LoginForm from '../../components/LoginForm';

export default function AdminLogin() {
  return (<AuthShell title="Admin portal" subtitle="Authorised administrators only." image="/images/events/tech-summit-lanka.svg" side={{ title: 'Keep EventHub running smoothly.', text: 'Review businesses, moderate events and monitor bookings.' }}>
    <LoginForm portal="admin" links={<span className="muted">Not an admin? Use the normal Login.</span>} /></AuthShell>);
}
