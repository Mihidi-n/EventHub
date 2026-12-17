import { useState } from 'react';
import { Ticket } from 'lucide-react';

// variant="color" for light backgrounds (header)
// variant="white" for dark backgrounds (footer, sidebar, login side panel)
export default function Logo({ variant = 'color', height = 40 }) {
  const [failed, setFailed] = useState(false);
  const src = variant === 'white' ? '/images/logo-white.png' : '/images/logo.png';
  if (failed) return (<><span className="logo-mark"><Ticket size={20} /></span>EventHub</>);
  return <img src={src} alt="EventHub" style={{ height, width: 'auto' }} onError={() => setFailed(true)} />;
}