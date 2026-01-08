# SuperLegalDoc AI

An AI-powered legal document assistant application with voice capabilities, bilingual support, and forensic document checking.

## Tech Stack

- **Frontend**: React + Tailwind CSS + Web Speech API + Lottie
- **Backend**: Node.js + Express
- **Database**: MongoDB (with Mongoose)
- **AI**: Gemini API
- **OCR**: Google Vision / Tesseract
- **Auth**: JWT
- **Storage**: S3 / GCS
- **Voice**: Web Speech API + Gemini TTS
- **Queue**: BullMQ + Redis
- **Real-time**: Socket.IO

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- Redis (for background job processing)
- npm or yarn

## Setup Instructions

### Backend Setup

1. Navigate to the server directory:
   ```
   cd server
   ```

2. Install dependencies:
   ```
   npm install
   ```
      node server/scripts/initDB.js

3. Create a `.env` file based on the provided template:
   ```
   cp .env.example .env
   ```

4. Update the `.env` file with your configuration:
   ```
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret_key
   REDIS_HOST=localhost
   REDIS_PORT=6379
   AWS_ACCESS_KEY_ID=your_aws_access_key
   AWS_SECRET_ACCESS_KEY=your_aws_secret_key
   AWS_REGION=us-east-1
   S3_BUCKET_NAME=your_s3_bucket_name
   ```

5. Initialize the database with sample data (optional):
   ```
   npm run init-db
   ```

6. Start the server:
   ```
   npm run dev
   ```

### Frontend Setup

1. Navigate to the client directory:
   ```
   cd client
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Start the development server:
   ```
   npm start
   ```

### Running Both Servers

To run both the frontend and backend servers simultaneously:

1. Start the backend server (from the `server` directory):
   ```
   npm run dev
   ```

2. In a new terminal, start the frontend server (from the `client` directory):
   ```
   npm start
   ```

The application will be available at `http://localhost:3000` and the API at `http://localhost:5000`.

## Features Implemented

### Frontend Features
1. **Index Page** (`/`): Landing page with navigation to login/register
2. **Register Page** (`/register`): User registration with role selection
3. **Login Page** (`/login`): Authentication with role-based redirection
4. **User Dashboard** (`/dashboard`): Protected user dashboard with robot assistant placeholder
5. **Advocate Dashboard** (`/advocate/dashboard`): Protected advocate dashboard
6. **Forgot Password**: Multi-step password reset process

### Backend Features
1. **Authentication System**: Complete JWT-based authentication with registration, login, and password reset
2. **Document Management**: Upload, processing pipeline, and retrieval of legal documents
3. **Case Management**: System for sharing documents between users and advocates
4. **Advocate Management**: Profile management and verification system
5. **Admin Panel**: User management and system auditing capabilities
6. **Worker System**: Background job processing for document analysis (forensic, OCR, AI)
7. **Multilingual Support**: Language preference handling for users

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/forgot-password` - Initiate password reset
- `POST /api/auth/reset-password` - Complete password reset

### User
- `GET /api/user/me` - Get current user profile (protected)

### Documents
- `POST /api/documents/upload` - Upload a document
- `GET /api/documents/:id` - Get document by ID
- `GET /api/documents` - Get user documents
- `POST /api/documents/:id/forensic` - Run forensic analysis on document

### Cases
- `POST /api/cases` - Create a new case
- `GET /api/cases/user` - Get user cases
- `GET /api/cases/advocate` - Get advocate cases
- `POST /api/cases/:id/status` - Update case status
- `POST /api/cases/:id/message` - Add message to case

### Advocates
- `GET /api/advocates/profile` - Get advocate profile
- `POST /api/advocates/profile` - Update advocate profile
- `GET /api/advocates/list` - Get list of advocates

### Admin
- `GET /api/admin/users` - Get all users
- `POST /api/admin/advocates/:id/verify` - Verify advocate
- `GET /api/admin/auditlogs` - Get audit logs

## Database Schema

### Users Collection
- `_id` (ObjectId)
- `name` (String)
- `email` (String, unique)
- `phone` (String)
- `passwordHash` (String)
- `role` (String: user/advocate/admin)
- `languagePref` (String: kannada/english)
- `verified` (Boolean)
- `licenseNumber` (String, for advocates)
- `verificationDocument` (String, URL to document)
- `createdAt` (Date)

### Documents Collection
- `_id` (ObjectId)
- `ownerId` (ObjectId, reference to User)
- `filename` (String)
- `s3Url` (String)
- `docType` (String: rental/bank-loan/employment/admission/funding/insurance/terms/other)
- `uploadedAt` (Date)
- `languageDetected` (String)
- `ocrRaw` (String)
- `parsedText` (String)
- `forensicReport` (Object)
- `summary` (Object)
- `clauses` (Array)
- `pictogramJson` (Object)
- `pictogramSvgUrl` (String)
- `hash` (String)
- `status` (String: uploaded/forensic-checked/ocr-done/ai-done/ready/forensic-suspect/error)

### Cases Collection
- `_id` (ObjectId)
- `documentId` (ObjectId, reference to Document)
- `userId` (ObjectId, reference to User)
- `advocateId` (ObjectId, reference to User)
- `status` (String: requested/accepted/rejected/in_progress/resolved)
- `permissions` (Object)
- `messages` (Array)
- `createdAt` (Date)
- `updatedAt` (Date)

## Application Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for detailed architecture information.

The application follows a client-server architecture with React frontend and Node.js/Express backend, connected to MongoDB for data storage. Authentication is handled via JWT tokens. Background processing is managed through BullMQ workers with Redis. File storage is handled via AWS S3.