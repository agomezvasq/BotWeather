# Medellin Weather Dashboard

A React + Node.js dashboard that reads `weather.csv`, shows weather indicators, and refreshes every 5 seconds.

## Features

- Login screen before dashboard
- Dark/light mode toggle
- Auto refresh from `weather.csv` every 5 seconds
- Temperature, humidity, and wind visualizations
- Optimized for small VPS deployments

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start in development mode (React + API):

   ```bash
   npm run dev
   ```

3. Build frontend for production:

   ```bash
   npm run build
   ```

4. Start production server:

   ```bash
   npm start
   ```

The app will be available at `http://localhost:3001` in production mode.

## Login credentials

By default:

- User: `admin`
- Password: `weather123`

Change them with environment variables:

- `VITE_DEMO_USER`
- `VITE_DEMO_PASSWORD`

## Production notes

- Backend reads `weather.csv` on each poll request.
- Keep `weather.csv` in the project root.
- For internet exposure on a VPS, use a reverse proxy (Nginx/Caddy) and open ports 80/443.
