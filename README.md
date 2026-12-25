# ValleyFlow Website (`valleyflow-website`)

Real-time flood monitoring web platform for the Rio Grande Valley (RGV), pairing a Next.js and Google Maps dashboard with telemetry from 915 MHz LoRa storm-drain sensor nodes.

- **Live Map & Website:** https://valleyflow-rgv.vercel.app
- **GoFundMe Campaign:** https://gofund.me/5453b62e2
- **Hardware & Firmware Repo:** https://github.com/Jaaztillo/valleyflow-hardware

## Tech Stack
- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS
- **Mapping:** Google Maps JavaScript API (`@react-google-maps/api`)
- **Backend & Payments:** Firebase Firestore, `/api/telemetry` ingestion, and Stripe API
- **Hardware Integration:** ValleyFlow V2.1 nodes (XIAO ESP32-C3, Wio-SX1262 LoRa, A02YYUW ultrasonic sensor, 18650 battery) via LoRa gateway

## Getting Started

1. Install dependencies and configure environment variables in `.env.local` (Google Maps key, Firebase credentials/service account, Stripe keys, and `TELEMETRY_API_KEY`).
2. Run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view the dashboard.
