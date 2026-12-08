import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

const TITLES = {
  '/my-parcels': 'My parcels',
  '/book': 'Book a parcel',
  '/agent': 'Dispatch',
};

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

export default function TopBar() {
  const { customer, role } = useAuth();
  const { pathname } = useLocation();

  return (
    <header className="topbar">
      <Link to="/" className="topbar__logo" aria-label="SwiftParcel home">
        <Logo size={20} />
      </Link>
      <h1 className="topbar__title">{TITLES[pathname] || 'SwiftParcel'}</h1>
      <div className="topbar__actions">
        {role === 'customer' && pathname !== '/book' && (
          <Link to="/book" className="btn btn--primary">
            Book a parcel
          </Link>
        )}
        <div className="user-chip">
          <span className="user-chip__avatar" aria-hidden="true">
            {initials(customer?.name)}
          </span>
          <span className="user-chip__text">
            <span className="user-chip__name">{customer?.name}</span>
            <span className="user-chip__role">{role}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
