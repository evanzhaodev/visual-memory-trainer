import { Link, useLocation } from 'react-router-dom'

export default function Nav() {
  const { pathname } = useLocation()
  const linkStyle = (to: string) => ({
    padding: '6px 10px',
    textDecoration: pathname === to ? 'underline' : 'none',
  })
  return (
    <nav style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
      <Link to="/" style={linkStyle('/')}>Home</Link>
      <Link to="/practice" style={linkStyle('/practice')}>Practice</Link>
      <Link to="/session" style={linkStyle('/session')}>Session</Link>
      <Link to="/plan" style={linkStyle('/plan')}>Plan</Link>
    </nav>
  )
}


