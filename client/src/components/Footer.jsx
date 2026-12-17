import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Ticket } from 'lucide-react';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="logo"><Logo variant="white" /></Link>
            <p style={{ marginTop: 14, maxWidth: 320 }}>Discover concerts, festivals, summits and more. Book tickets in a few clicks, or host your own event with EventHub for Business.</p>
          </div>
          <div><h4>Explore</h4><ul><li><Link to="/events">All Events</Link></li><li><Link to="/events?category=music">Music</Link></li><li><Link to="/events?category=tech">Technology</Link></li><li><Link to="/events?category=food">Food & Drink</Link></li></ul></div>
          <div><h4>EventHub</h4><ul><li><Link to="/about">About & Contact</Link></li><li><Link to="/register">Create Account</Link></li><li><Link to="/login">Login</Link></li><li><Link to="/business">EventHub for Business</Link></li></ul></div>
          <div><h4>Contact</h4><ul><li><Mail size={14} style={{ marginRight: 8 }} />hello@eventhub.lk</li><li><Phone size={14} style={{ marginRight: 8 }} />+94 11 000 0000</li><li><MapPin size={14} style={{ marginRight: 8 }} />Colombo, Sri Lanka</li></ul></div>
        </div>
        <div className="footer-bottom"><span>&copy; {new Date().getFullYear()} EventHub. Student project - payments are simulated.</span><span>Built with React, Node.js & MongoDB</span></div>
      </div>
    </footer>
  );
}
