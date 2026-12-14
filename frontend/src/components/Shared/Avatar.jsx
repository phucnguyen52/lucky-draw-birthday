import { img } from '../../helpers/url.js';

export default function Avatar({ p }) {
  if (p.avatar) return <img className="av" src={img(p.avatar)} alt="" />;
  const label = String(p.name || p.ticket_code || p.code || '?').trim();
  return <div className="av ph">{label.split(' ').pop()[0]}</div>;
}
