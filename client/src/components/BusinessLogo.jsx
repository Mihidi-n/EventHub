import { useState } from 'react';
import { initials } from '../utils/format';

// Company logo with an initials fallback when there is no logo (or the image fails to load)
export default function BusinessLogo({ business, size = 56 }) {
  const [bad, setBad] = useState(false);
  const style = { width: size, height: size, borderRadius: size * 0.28, flex: 'none' };
  if (business?.logoUrl && !bad) return <img src={business.logoUrl} alt={`${business.name} logo`} style={{ ...style, objectFit: 'cover' }} onError={() => setBad(true)} />;
  return <span className="avatar" style={{ ...style, fontSize: size * 0.34 }}>{initials(business?.name || '?')}</span>;
}
