import { Link } from 'react-router-dom'
import Nav from './Nav'

export default function Home() {
  return (
    <div style={{ maxWidth: 920, margin: '0 auto', padding: 24 }}>
      <Nav />
      <h1>Visual Memory Trainer</h1>
      <p>Train your ability to encode and reconstruct images with structured drills.</p>
      <nav style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
        <Link to="/practice">Start Practice</Link>
        <Link to="/session">Resume Session</Link>
        <Link to="/plan">Plan</Link>
      </nav>
      <section style={{ marginTop: 24 }}>
        <h3>How it works</h3>
        <ul>
          <li>Pick images and choose a scanning strategy.</li>
          <li>Study with overlays (grid, scan lines, clock-face).</li>
          <li>Recall by answering randomized questions about the image.</li>
        </ul>
      </section>
    </div>
  )
}


