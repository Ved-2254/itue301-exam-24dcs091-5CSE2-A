import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import Logo from './Logo';

// Left icon rail on desktop, bottom tab bar on mobile. Uses Link/NavLink: no full-page reload.
export default function NavBar() {
  const { role, logout } = useAuth();
  const navigate = useNavigate();
  const isStaff = role === 'agent' || role === 'admin';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="rail" aria-label="Main">
      <Link to="/" className="rail__brand" aria-label="SwiftParcel home">
        <Logo size={26} />
      </Link>

      <div className="rail__links">
        {role === 'customer' && (
          <>
            <NavLink to="/my-parcels" className="rail__link">
              <Icon name="list" />
              <span>Parcels</span>
            </NavLink>
            <NavLink to="/book" className="rail__link">
              <Icon name="plus" />
              <span>Book</span>
            </NavLink>
          </>
        )}
        {isStaff && (
          <NavLink to="/agent" className="rail__link">
            <Icon name="route" />
            <span>{role === 'admin' ? 'Admin' : 'Agent'}</span>
          </NavLink>
        )}
      </div>

      <button type="button" className="rail__link rail__logout" onClick={handleLogout}>
        <Icon name="logout" />
        <span>Log out</span>
      </button>
    </nav>
  );
}
