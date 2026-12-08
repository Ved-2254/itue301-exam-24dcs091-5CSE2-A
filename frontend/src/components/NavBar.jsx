import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, customer, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/" className="brand">
          Swift<span>Parcel</span>
        </Link>

        {token && (
          <nav className="navbar__links" aria-label="Main">
            {role === 'customer' && (
              <>
                <NavLink to="/book">Book a parcel</NavLink>
                <NavLink to="/my-parcels">My parcels</NavLink>
              </>
            )}
            {(role === 'agent' || role === 'admin') && (
              <NavLink to="/agent">{role === 'admin' ? 'Admin panel' : 'Agent panel'}</NavLink>
            )}
          </nav>
        )}

        {token && (
          <div className="navbar__user">
            <span className="mono">{customer?.email}</span>
            <span className="role-tag">{role}</span>
            <button type="button" className="btn btn--ghost" onClick={handleLogout}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
