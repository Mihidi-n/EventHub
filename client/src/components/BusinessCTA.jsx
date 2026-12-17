import { Link } from 'react-router-dom';
import { Store, ArrowRight } from 'lucide-react';

// "Hosting an event? EventHub for Business" - leads to the business portal, NOT attendee registration.
export default function BusinessCTA() {
  return (
    <section className="section" id="business-cta">
      <div className="container">
        <div className="cta-band">
          <div className="txt">
            <span className="badge dark" style={{ background: 'rgba(245,242,255,.16)', color: '#fff' }}><Store size={14} style={{ marginRight: 6 }} /> EventHub for Business</span>
            <h2>Hosting an event?</h2>
            <p>Publish your events to thousands of attendees, create ticket types, and manage every booking from one dashboard. No attendee account needed - get started with a business account.</p>
            <div className="row wrap">
              <Link to="/business/register" className="btn light">Business Sign Up <ArrowRight size={16} /></Link>
              <Link to="/business/login" className="btn secondary" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)' }}>Business Login</Link>
            </div>
          </div>
          <img src="/images/cta-business.svg" alt="Conference stage with audience" />
        </div>
      </div>
    </section>
  );
}
