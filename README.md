# Visual Memory Trainer

Train your visual memory with time-boxed study, structured recall questions, and a quick reference review flow. Pick real images from the web, study them with overlays, answer randomized prompts to test your recall, then immediately review all references to self‑check.

## Features

- Study with overlays: 3×3 grid, scan lines, or clock-face guides
- Full-frame image display while studying (no cropping)
- Recall via randomized Q&A prompts (e.g., item count, dominant colors, subject location)
- One-click Review: see all reference images after recall to double-check your answers
- Built-in image search via Openverse/Wikimedia with curated suggestions

Note: Drawing and progress logging features have been removed by design.

## Tech Stack

- Client: React + TypeScript + Vite
- Server: Express + TypeScript
- Image sources: Openverse and Wikimedia (via server proxy endpoints)

## Getting Started

### Prerequisites

- Node.js 18+ (LTS recommended)

### Install

```bash
npm install
```

### Run in development

```bash
npm run dev
```

- Client dev server: http://localhost:5173
- API server: http://localhost:4000

### Build for production

```bash
npm run build
npm start
```

- The server will serve the built client at http://localhost:4000

## Usage Tutorial

1) Pick images (Practice)
- Go to “Start Practice”.
- Use the search box or click a suggestion (e.g., “office desk pens”).
- Select multiple images (click tiles). The sticky footer shows your selection count.
- Click “Start session →” to launch a session with the selected references.

2) Study the reference
- In the Session page, set study and recall durations as desired.
- Choose an overlay: None, Grid, Scan lines, or Clock-face.
- Click Start to begin studying. The image is shown full-frame with your overlay and a countdown.

3) Recall with Q&A prompts
- Click “Go to Recall” (or it switches automatically when the study timer ends).
- Answer the randomized questions (e.g., roughly how many items, dominant colors, subject location, background tone, etc.).
- Click “Finish Recall” when done, or wait for the recall timer to expire.

4) Review all references
- After finishing recall, a Review panel displays all your reference images in a grid.
- Use “Back to Recall” if you want to adjust answers.
- Click “Next Image” to continue the session with the next reference or “Finish Session” to end.

## Configuration

- Environment:
  - IMAGE_PROVIDER (optional): `openverse`, `wikimedia`, or `auto` (default).
- Suggestions: edit the lists under `server/src/index.ts` in the `/api/suggestions` handler.

## API Endpoints (Server)

- GET `/api/images?q=...&pageSize=...` — search images via Openverse/Wikimedia
- GET `/api/suggestions?mode=mixed|faces|still|scenes` — curated search suggestions

## Notes

- This app does not store any progress or answers; it is intentionally self‑guided.
- Images are sourced from public providers; respect the image licenses.

## License

See `LICENSE` in this repository.