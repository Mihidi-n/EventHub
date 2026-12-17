import { Link } from 'react-router-dom';
import { Ticket, ArrowLeft } from 'lucide-react';
import Logo from './Logo';

export default function AuthShell({ title, subtitle, side, image = '/images/events/colombo-music-festival.svg', backTo = '/', backLabel = 'Back to Home', children }) {
  return (
    <div className="auth">
      <div className="auth-side"><img src={image} alt="" />
        <Link to="/" className="logo"><Logo variant="white" /></Link>
        <div><h2>{side?.title}</h2><p>{side?.text}</p></div>
        <small style={{ color: 'var(--lav)' }}>&copy; {new Date().getFullYear()} EventHub</small></div>
      <div className="auth-main"><div className="auth-box stack" style={{ gap: 20 }}>
        <Link to={backTo} className="btn ghost sm" style={{ alignSelf: 'flex-start', paddingLeft: 0 }}><ArrowLeft size={16} /> {backLabel}</Link>
        <div><h1>{title}</h1><p className="muted">{subtitle}</p></div>
        {children}</div></div>
    </div>
  );
}
