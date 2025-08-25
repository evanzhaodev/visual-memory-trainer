import Nav from './Nav'

export default function Plan() {
  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 16 }}>
      <Nav />
      <h2>Plan</h2>
      <p>Follow an 8-week progressive plan. Each day includes:</p>
      <ul>
        <li>Warm-up (5 min): attention and encoding.</li>
        <li>Main drill (20–30 min): targeted scene/object practice.</li>
        <li>Transfer (5–15 min): drawing or delayed recall.</li>
        <li>Log (2 min): record details and accuracy.</li>
      </ul>
      <p>Use Practice to select images and Session to run timed drills.</p>
    </div>
  )
}


