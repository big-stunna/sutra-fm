# Rules for every batch
Project: Sutra.fm (React 19 + Vite + Tailwind 4; Node handler in server/, Vercel function in api/). Sarvam hackathon entry, deadline 29 Dec 2026.
- You can edit files but cannot run commands. Do not commit, push or deploy. Never create or read .env files.
- Keep the visual identity: reuse the CSS variables, Button, surface-card classes and fonts. Must work in light, dark and at 390px. Keyboard accessible.
- No fake functionality. Every visible control works or is removed. Never present sample data as real; never attach invented people to real institutions.
- All Sarvam calls stay in server/sarvam.ts; the key never reaches the browser. Use only the Sarvam endpoints and fields already in the code or given in your prompt.
- Demo mode (no SARVAM_API_KEY) and local mode (no Supabase) must keep working.
- No new dependencies. Available: fflate, pdfjs-dist, @supabase/supabase-js, framer-motion, lucide-react, react-router-dom.
- Small, typed code (tsc --noEmit must pass). Server imports use .js extensions. Add node:test tests in tests/ for new logic. Never weaken existing tests.
- End with a short report: files changed, what works, what is not finished.
