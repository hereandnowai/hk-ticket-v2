# HNHK – Hexagon Komputers Ticketing System (MVP)

A mobile-first ticketing system for IT hardware sales & servicing companies.

## Project Structure
- **/mobile**: React Native (Expo) mobile application.
- **/server**: Node.js/Express API with Prisma & PostgreSQL.

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** (v18+)
- **PostgreSQL** (Ensure it's running locally or have a connection string)
- **Expo Go** (app installed on your mobile device for testing)

### 2. Backend Setup (`/server`)
1. **Install dependencies**:
   ```bash
   cd server
   npm install
   ```
2. **Setup Environment**:
   - Copy `.env.example` to `.env`
   - Update `DATABASE_URL` with your PostgreSQL credentials.
   - Update `JWT_SECRET` with a secure phrase.
3. **Database Migration & Seed**:
   ```bash
   # Create tables
   npm run prisma:migrate
   # Seed default users (Admin, Engineer, Client)
   npm run prisma:seed
   ```
4. **Start the server**:
   ```bash
   npm run dev
   ```

### 3. Mobile Setup (`/mobile`)
1. **Install dependencies**:
   ```bash
   cd mobile
   npm install
   ```
2. **Configure API URL**:
   - Create a `.env` file in `/mobile`.
   - Set `EXPO_PUBLIC_API_URL` to your backend URL.
   - For local testing on physical devices, use your computer's IP: `http://192.168.x.x:5001/api`.
3. **Start Expo Go**:
   ```bash
   npx expo start
   ```
4. **Scan QR Code**: Open the "Expo Go" app on your iOS/Android device and scan the code.

---

## 📱 Real-Device Testing & Distribution (EAS Build)

To test the app as a standalone installable file (`.apk` or iOS build) without Expo Go:

### 1. Enable Public API Access
Use the permanent Cloudflare Tunnel route:
```bash
# Ensure your local backend is running on port 5007
# The mobile app will connect via:
https://mac-hnhk-ticket-api.ruthranraghavan.com/api
```
Update `EXPO_PUBLIC_API_URL` in `/mobile/.env`.

### 2. Build for Android (APK)
1. Login to Expo: `npx eas login`
2. Configure project: `npx eas build:configure`
3. Run preview build:
   ```bash
   eas build -p android --profile preview
   ```
4. This will generate an installable `.apk` file. Share the link/file with testers.

### 3. Build for iOS (Internal/TestFlight)
1. Run preview build:
   ```bash
   eas build -p ios --profile preview
   ```
2. Follow the prompt to set up your Apple Developer credentials.
3. Once finished, testers can install via the link provided by EAS.

---

## 🔑 Default Accounts (Seeded)

| Role     | Email                | Password    |
|----------|----------------------|-------------|
| Admin    | admin@hnhk.com       | password123 |
| Engineer | eng1@hnhk.com        | password123 |
| Client   | client@example.com   | password123 |

---

## 🛠 Features (MVP)
- **Role-Based Access**: Client, Engineer, and Admin roles.
- **Admin Management**: Admin can create Client and Engineer accounts directly.
- **Ticket Workflow**: `NEW` → `ASSIGNED` → `IN_PROGRESS` → `RESOLVED` → `CLOSED`.
- **Job Acceptance**: Engineers must accept assigned jobs before starting work.
- **Cost Estimates**: Clients can see (and must accept) price estimates during ticket creation.
- **Push Notifications**: Real-time notifications for status changes, assignments, and payments.
- **Invoicing & Payments**: Admin can generate invoices; Clients can pay via UPI QR code.
- **Form Validation**: Client-side validation using Zod and React Hook Form.
