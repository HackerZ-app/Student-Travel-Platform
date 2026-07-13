# Campus Travel-Sharing Platform — Architecture & Implementation Plan

We are transforming the existing single-user / group-chat trip planner into a **unified, privacy-oriented campus travel-sharing platform**. This allows college students to post travel plans (local transit to stations/airports or train journeys), split cab/auto costs, and find verified campus companions while maintaining strict data privacy until mutual agreement (`ACCEPTED` request).

---

## User Review Required

> [!IMPORTANT]
> **College Domain Restriction Strategy**: We propose enforcing email verification against `process.env.ALLOWED_COLLEGE_DOMAIN` (defaulting to `@college.edu.in`). This check will be enforced at **both** the validation schema level (Zod) and backend API route level (`/api/auth/register`).

> [!NOTE]
> **Schema Deprecation vs. Migration**: The existing `Trip`, `Group`, `GroupMember`, and `Message` models will be preserved alongside the new `Journey` and `Request` models during Phase 1 API integration so existing pages do not crash immediately, and can then be replaced/cleaned up as we migrate the UI to use `Journey`.

---

## Open Questions

1. **Gender Field Format**: Should `gender` on the `User` model be a strict Prisma enum (`enum Gender { MALE FEMALE NON_BINARY OTHER PREFER_NOT_TO_SAY }`) or an optional string (`String?`)? *Recommendation: Strict `enum Gender` for clean filtering when users search for same-gender travel companions.*
2. **Train Number & Transit Point**: Should `trainNumber` and `transitPoint` be indexed for high-performance filtering during search? *Recommendation: Add `@@index([transitPoint, departureWindow])` and `@@index([trainNumber])` on `Journey`.*
3. **Existing Trip Models**: Are `Trip`, `Group`, and `Message` still needed long-term, or should we plan to remove them once `Journey` and `Request` UI components are built? *Recommendation: Deprecate `Trip` and transition entirely to `Journey` and `Request`.*

---

## 1. Architecture Analysis of Existing Workspace

### A. Folder Layout & Tech Stack
* **Framework**: Next.js `16.1.1` (App Router) with TypeScript (`5.x`) and React `19.2.3`.
* **Database & ORM**: Prisma `6.19.1` utilizing SQLite (`file:./dev.db`).
* **Authentication**: Auth.js / NextAuth `v5.0.0-beta.30` (`@auth/prisma-adapter` `v2.11.1`, `bcryptjs` for credential hashing).
* **Validation**: Zod `v4.3.4` (`src/lib/validations/auth.ts` and `trip.ts`).

### B. Existing Authentication Flow (`src/auth.ts`, `src/auth.config.ts`, `src/app/api/auth/register/route.ts`)
* Uses JWT session strategy (`session: { strategy: "jwt" }`).
* Implements `Credentials` provider checking `db.user.findUnique({ where: { email } })` and `bcrypt.compare()`.
* **Current Security Gap**: Any arbitrary email address (e.g. `@gmail.com`, `@yahoo.com`) can currently register via `POST /api/auth/register` and pass `loginSchema` checks. There is no domain restriction.

---

## 2. Proposed Database Schema Design (`prisma/schema.prisma`)

Below is the proposed update for `prisma/schema.prisma` introducing `JourneyStatus`, `RequestStatus`, `Gender`, `Journey`, and `Request` while updating `User`.

```prisma
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

generator client {
  provider = "prisma-client-js"
}

enum Gender {
  MALE
  FEMALE
  NON_BINARY
  OTHER
  PREFER_NOT_TO_SAY
}

enum JourneyStatus {
  OPEN
  FULL
  COMPLETED
  CANCELLED
}

enum RequestStatus {
  PENDING
  ACCEPTED
  REJECTED
  CANCELLED
}

model User {
  id            String    @id @default(cuid())
  name          String?
  email         String    @unique
  emailVerified DateTime?
  image         String?
  password      String?
  gender        Gender?
  
  // Custom verification & profile info
  bio           String?
  university    String?
  isVerified    Boolean   @default(false)
  
  // New Journey & Request Relationships
  createdJourneys Journey[] @relation("JourneyCreator")
  requests        Request[] @relation("Requester")
  
  // Existing Auth/Legacy Relations
  accounts      Account[]
  sessions      Session[]
  trips         Trip[]
  memberships   GroupMember[]
  messages      Message[]
  
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}

model Journey {
  id              String        @id @default(cuid())
  creatorId       String
  creator         User          @relation("JourneyCreator", fields: [creatorId], references: [id], onDelete: Cascade)
  
  origin          String        // e.g., "Hostel Block A", "Main Campus Gate"
  transitPoint    String        // e.g., "Railway Station", "Airport Terminal 2"
  destination     String        // e.g., "City Center", "Hometown"
  trainNumber     String?       // e.g., "12627" (Optional for local transit)
  departureWindow DateTime      // Exact or approximate departure window
  availableSeats  Int           // Total available seats for cost splitting
  status          JourneyStatus @default(OPEN)
  
  requests        Request[]     @relation("JourneyRequests")
  
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@index([transitPoint, departureWindow])
  @@index([trainNumber])
}

model Request {
  id          String        @id @default(cuid())
  journeyId   String
  journey     Journey       @relation("JourneyRequests", fields: [journeyId], references: [id], onDelete: Cascade)
  
  requesterId String
  requester   User          @relation("Requester", fields: [requesterId], references: [id], onDelete: Cascade)
  
  status      RequestStatus @default(PENDING)
  message     String?       // Optional note (e.g., "I have 1 small suitcase, leaving at 4 PM")
  
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt

  @@unique([journeyId, requesterId]) // Prevent duplicate requests for the same journey
}

// NextAuth Models
model Account {
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  session_state     String?
 
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
 
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
 
  @@id([provider, providerAccountId])
}
 
model Session {
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
 
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
 
model VerificationToken {
  identifier String
  token      String
  expires    DateTime
 
  @@id([identifier, token])
}

// Legacy models preserved for Phase 1 transition
model Trip {
  id          String   @id @default(cuid())
  origin      String
  destination String
  date        DateTime
  time        String?
  mode        String
  description String?
  userId      String
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  groupId     String?  @unique
  group       Group?   
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Group {
  id        String   @id @default(cuid())
  name      String?
  tripId    String   @unique
  trip      Trip     @relation(fields: [tripId], references: [id], onDelete: Cascade)
  members   GroupMember[]
  messages  Message[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model GroupMember {
  id        String   @id @default(cuid())
  groupId   String
  group     Group    @relation(fields: [groupId], references: [id], onDelete: Cascade)
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  role      String   @default("MEMBER")
  joinedAt  DateTime @default(now())
  @@unique([groupId, userId])
}

model Message {
  id        String   @id @default(cuid())
  content   String
  groupId   String
  group     Group    @relation(fields: [groupId], references: [id], onDelete: Cascade)
  senderId  String
  sender    User     @relation(fields: [senderId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
}
```

---

## 3. Security & Privacy Logic

### A. College Domain Verification (Strict Registration Restriction)
We will enforce domain validation so that only verified college students can register:
1. **Zod Validation Level (`src/lib/validations/auth.ts`)**:
   ```typescript
   const ALLOWED_DOMAIN = process.env.ALLOWED_COLLEGE_DOMAIN || "college.edu.in";
   export const registerSchema = z.object({
     name: z.string().min(2),
     email: z.string().email().refine(
       (email) => email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN.toLowerCase()}`),
       { message: `Registration is restricted to @${ALLOWED_DOMAIN} student email addresses.` }
     ),
     // ...
   });
   ```
2. **API Route Enforcement (`src/app/api/auth/register/route.ts`)**:
   Verify `email.toLowerCase().endsWith("@" + allowedDomain)` directly inside `POST /api/auth/register` before interacting with Prisma to prevent bypassing frontend validation.

### B. Privacy Masking & Contact Hiding in API Responses
When users fetch public `Journey` listings (`GET /api/journeys`):
* **Public/Pending View**:
  * Strip sensitive PII from `creator` (hide full email, phone number if added later, exact room number).
  * Only expose: `name` (or first name + last initial), `gender`, `university`, and non-sensitive journey metadata (`origin`, `transitPoint`, `destination`, `trainNumber`, `departureWindow`, `availableSeats`).
* **Accepted View (`RequestStatus.ACCEPTED`)**:
  * When a user queries a journey they are part of (or when the creator views accepted requests), the API will check if `request.status === "ACCEPTED"`.
  * Only when `ACCEPTED` is confirmed in the database does the API payload include full contact details (email, avatar image, full name, exact coordinate details) between `creator` and `requester`.

---

## 4. Proposed Changes & Implementation Step-by-Step

We will execute structural and backend API changes first without modifying all frontend feed UI components yet.

### Database Schema & Validations

#### [MODIFY] [schema.prisma](file:///c:/Users/PHY/Downloads/STP-f1-main/STP-f1-main/stp-platform/prisma/schema.prisma)
* Add enums `Gender`, `JourneyStatus`, `RequestStatus`.
* Add `Journey` and `Request` models with proper relations and indices.
* Update `User` model to include `gender`, `createdJourneys`, `requests`.

#### [MODIFY] [auth.ts](file:///c:/Users/PHY/Downloads/STP-f1-main/STP-f1-main/stp-platform/src/lib/validations/auth.ts)
* Update `registerSchema` to enforce `process.env.ALLOWED_COLLEGE_DOMAIN || "college.edu.in"`.

#### [NEW] [journey.ts](file:///c:/Users/PHY/Downloads/STP-f1-main/STP-f1-main/stp-platform/src/lib/validations/journey.ts)
* Zod schemas for creating a journey (`createJourneySchema`) and joining/responding (`createRequestSchema`, `updateRequestStatusSchema`).

---

### Backend API Routes

#### [MODIFY] [route.ts](file:///c:/Users/PHY/Downloads/STP-f1-main/STP-f1-main/stp-platform/src/app/api/auth/register/route.ts)
* Enforce `@college.edu.in` (or `.env` configured domain) server-side rejection (HTTP 403 Forbidden).
* Support saving `gender` upon registration if provided.

#### [NEW] [route.ts](file:///c:/Users/PHY/Downloads/STP-f1-main/STP-f1-main/stp-platform/src/app/api/journeys/route.ts)
* `GET /api/journeys`: List available (`OPEN`) journeys with filtering (`transitPoint`, `trainNumber`, `destination`). Applies privacy masking to creator details unless the querying user has an `ACCEPTED` request.
* `POST /api/journeys`: Create a new `Journey` authenticated via `auth()`.

#### [NEW] [route.ts](file:///c:/Users/PHY/Downloads/STP-f1-main/STP-f1-main/stp-platform/src/app/api/journeys/[id]/route.ts)
* `GET /api/journeys/[id]`: Get details of a specific journey. Unmasks contact info only if current user is creator or an accepted companion.
* `PATCH /api/journeys/[id]`: Update journey status (e.g., mark `FULL` or `COMPLETED`) by creator.
* `DELETE /api/journeys/[id]`: Cancel/delete journey by creator.

#### [NEW] [route.ts](file:///c:/Users/PHY/Downloads/STP-f1-main/STP-f1-main/stp-platform/src/app/api/requests/route.ts)
* `POST /api/requests`: Submit a join request (`PENDING`) for a journey with an optional `message`.

#### [NEW] [route.ts](file:///c:/Users/PHY/Downloads/STP-f1-main/STP-f1-main/stp-platform/src/app/api/requests/[id]/route.ts)
* `PATCH /api/requests/[id]`: Creator accepts or rejects a request (`ACCEPTED` / `REJECTED`). Automatically decrements `availableSeats` on the `Journey` if accepted, and marks journey `FULL` if seats reach 0.

---

## Verification Plan

### Automated Tests / Commands
1. **Schema Generation & Push**:
   ```bash
   npx prisma generate
   npx prisma db push
   ```
2. **Build & Type Check**:
   ```bash
   npm run build
   ```

### Manual API Verification
1. Test `/api/auth/register` with non-college email (expect `403 Forbidden` / `400 Bad Request`) vs `@college.edu.in` email (expect `201 Created`).
2. Test `POST /api/journeys` with an authenticated user session to create a journey with `origin`, `transitPoint`, `availableSeats: 3`.
3. Test `GET /api/journeys` as an unauthenticated or third-party user and verify that creator `email` / sensitive data is stripped/masked in JSON.
4. Test `POST /api/requests` to request joining a journey.
5. Test `PATCH /api/requests/[id]` as creator setting status to `ACCEPTED`, then re-query `GET /api/journeys/[id]` as the accepted companion to verify full contact details are now unlocked.
