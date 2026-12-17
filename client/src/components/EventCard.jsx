import { Link } from 'react-router-dom';
import { Calendar, MapPin, ArrowRight } from 'lucide-react';
import { EventImage } from './UI';
import { day, mon, fmtDate, fmtTime, fmtMoney } from '../utils/format';

export default function EventCard({ event: e }) {
  return (
    <article className="card event-card">
      {/* the picture: sits at the top normally, and slowly grows to fill the whole card on hover */}
      <div className="ec-bg" aria-hidden="true"><EventImage src={e.imageUrl} alt="" /><span className="ec-shade" /></div>
      <Link to={`/events/${e._id}`} className="img" aria-label={e.title} />
      
      <span className={`avail ${e.soldOut ? 'bad' : 'ok'}`}>{e.soldOut ? 'Sold out' : 'Available'}</span>
      <div className="datebox"><b>{day(e.date)}</b><small>{mon(e.date)}</small></div>
      <div className="body">
        <h3><Link to={`/events/${e._id}`}>{e.title}</Link></h3>
        <div className="meta"><Calendar size={15} /> {fmtDate(e.date)} &middot; {fmtTime(e.startTime)}</div>
        <div className="meta"><MapPin size={15} /> {e.location}</div>
        <div className="foot">
          <div className="price-from">{e.minPrice ? <>From<b>{fmtMoney(e.minPrice)}</b></> : <>Tickets<b>Coming soon</b></>}</div>
          <Link to={`/events/${e._id}`} className="btn sm">View Details <ArrowRight size={15} /></Link>
        </div>
      </div>
    </article>
  );
}