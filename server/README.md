# HNHK Ticketing System - Backend (MVP)

This is the backend for the Hexagon Komputers Ticketing System, built with Node.js, Express, TypeScript, and Prisma.

## Tech Stack
- **Runtime:** Node.js
- **Framework:** Express + TypeScript
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Validation:** Zod
- **Authentication:** JWT

## Prerequisites
- Node.js (v18+)
- PostgreSQL database instance

## Setup Instructions

1. **Install Dependencies**
   ```bash
   cd server
   npm install
   ```

2. **Environment Configuration**
   - Copy `.env.example` to `.env`
   - Update `DATABASE_URL` with your PostgreSQL connection string.
   - Update `JWT_SECRET` with a secure key.

3. **Database Migration**
   Initialize the database schema:
   ```bash
   npm run prisma:migrate
   ```

4. **Seed Database**
   Create initial users (1 Admin, 2 Engineers, 1 Client) and a sample ticket:
   ```bash
   npm run prisma:seed
   ```

5. **Run the Server**
   ```bash
   # Development mode (with auto-reload)
   npm run dev
   
   # Production mode (built version)
   npm run build
   npm start
   ```
   The server will start at `http://localhost:5001`.

## Deployment & External Testing

### 1. Cloud Database (Optional but recommended for testing)
To allow the backend to be accessed from anywhere without local DB dependencies:
1. Create a free PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com).
2. Copy the "Connection String".
3. Update `DATABASE_URL` in your `.env` file.
4. Run migrations: `npm run prisma:migrate`.

### 2. Public Access to Local Backend (Permanent Cloudflare Tunnel)
If you are hosting the backend on your MacBook and want to expose it permanently:

#### A. Configure Backend
Ensure the backend is running on port `5007` and binding to `0.0.0.0`.
- Update `.env`: `PORT=5007`

#### B. Configure Cloudflare Tunnel
1.  **Find your Tunnel UUID**:
    ```bash
    cloudflared tunnel list
    ```
2.  **Edit/Create `~/.cloudflared/config.yml`**:
    ```yaml
    tunnel: <YOUR_TUNNEL_UUID>
    credentials-file: /Users/<YOUR_USER>/.cloudflared/<YOUR_TUNNEL_UUID>.json

    ingress:
      - hostname: mac-hnhk-ticket-api.ruthranraghavan.com
        service: http://localhost:5007
      - service: http_status:404
    ```

#### C. Run as a Service
To ensure the tunnel starts automatically on login:
```bash
# Install as a launchd service
cloudflared service install

# Start the service
sudo launchctl start com.cloudflare.cloudflared
```

#### D. Verification
```bash
# Test local connectivity
curl http://localhost:5007/health

# Test remote connectivity
curl https://mac-hnhk-ticket-api.ruthranraghavan.com/health
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Create a new user
- `POST /api/auth/login` - Login and get JWT

### Tickets
- `GET /api/tickets` - List tickets (filtered by user role)
- `POST /api/tickets` - Create a new ticket (Client only)
- `GET /api/tickets/:id` - Get ticket details and history
- `PATCH /api/tickets/:id/assign` - Assign an engineer to a ticket (Admin only)
- `PATCH /api/tickets/:id/status` - Update ticket status (Admin/Engineer only)

### System
- `GET /health` - Health check endpoint

## Seeding Details
| Role     | Email                | Password    |
|----------|----------------------|-------------|
| Admin    | admin@hnhk.com       | password123 |
| Engineer | eng1@hnhk.com        | password123 |
| Engineer | eng2@hnhk.com        | password123 |
| Client   | client@example.com   | password123 |

## Testing
A Postman collection is provided in `server/postman_collection.json`.
Import it into Postman and set the `baseUrl` and `token` variables.
