# System Design & UML Modeling Diagrams
## Nile University Lost & Found System (CSCI313 — Phase 2)

All diagrams below are authored in **Mermaid** so they render directly on GitHub and remain version-controlled alongside the codebase. They cover every modeling perspective from CSCI313 lectures:
1. **UML Use Case Diagram** (+ Use Case Summary Specifications)
2. **UML Class Diagram** (Domain & Application Architecture)
3. **UML Sequence Diagram A** (Claim Verification via Automatic Checking System & Pickup Email)
4. **UML Sequence Diagram B** (Unlabelled Item Claim & Manual Registrar Admin Approval)
5. **UML State Machine Diagrams** (Lost Item Lifecycle & Claim Lifecycle)
6. **Database Entity-Relationship (ER) Diagram** (`users`, `sessions`, `items`, `claims`, `emails`)
7. **System Architecture & CI/CD Deployment Diagram**

---

## 1. UML Use Case Diagram

Shows the actors interacting with the **NU Lost & Found System** boundary, role permissions, and `<<include>>` / `<<extend>>` relationships between use cases.

```mermaid
flowchart LR
    Guest["Actor: Guest / Campus Visitor"]
    User["Actor: Authenticated User (Student / Doctor / Staff)"]
    StaffDoc["Actor: Doctor / Staff"]
    Admin["Actor: Registrar Admin"]
    EmailOut["Actor: Pickup Email Inbox"]

    subgraph System["Nile University Lost & Found System"]
        UC1["UC-01: Browse Active Lost Items & Counter"]
        UC2["UC-02: Search Items by ID, Name, Location or Category"]
        UC3["UC-03: View Item Details"]
        UC4["UC-04: Register Account (Student / Doctor / Staff)"]
        UC5["UC-05: Log In / Log Out"]

        UC6["UC-06: Submit Item Claim Form"]
        UC7["UC-07: Automatic Checking System ID Comparison"]
        UC8["UC-08: View My Claims & Pickup Emails"]

        UC9["UC-09: View Recovered Items Archive"]

        UC10["UC-10: Add Found Item (with Optional Owner ID)"]
        UC11["UC-11: Edit Item Details"]
        UC12["UC-12: Mark Item as Recovered (Soft Removal)"]
        UC13["UC-13: Restore / Undo Item Recovery"]
        UC14["UC-14: Review Pending Claims (Approve / Reject) & Stats"]
        UC15["UC-15: Send Registrar Office Pickup Email"]
    end

    Guest --> UC1
    Guest --> UC2
    Guest --> UC3
    Guest --> UC4
    Guest --> UC5

    User --> UC1
    User --> UC2
    User --> UC5
    User --> UC6
    User --> UC8

    StaffDoc --> UC9

    Admin --> UC5
    Admin --> UC9
    Admin --> UC10
    Admin --> UC11
    Admin --> UC12
    Admin --> UC13
    Admin --> UC14

    UC6 -. "«extend» (when submitTo = checking-system)" .-> UC7
    UC7 -. "«include» (on ID match)" .-> UC12
    UC7 -. "«include» (on ID match)" .-> UC15
    UC14 -. "«include» (on Admin Approve)" .-> UC12
    UC14 -. "«include» (on Admin Approve)" .-> UC15
    UC15 --> EmailOut
```

### Key Use Case Descriptions

| Use Case | Primary Actor | Preconditions | Main Success Flow | Postconditions |
| --- | --- | --- | --- | --- |
| **UC-02: Search Items** | Any Actor | Server running | Actor enters numeric ID or text keyword (name, location, description, category) and optional category filter; system returns matching `available` items. | Filtered active item cards displayed. |
| **UC-06 & UC-07: Claim via Checking System** | Student / Doctor / Staff | User logged in; item is `available` | User enters University ID + proof and selects **Checking System**. System compares `item.ownerUniversityId` with `user.universityId`. On match, claim is `approved`. | Item status becomes `recovered`; pickup email stored and shown in user's inbox. |
| **UC-10: Add Found Item** | Registrar Admin | Admin logged in | Admin submits item name, category, location, optional `ownerUniversityId` written on item, and `requireNationalId` checkbox. | Item saved as `available`; active counter increments by 1; `ownerUniversityId` kept private from non-admins. |
| **UC-14: Review Pending Claims** | Registrar Admin | Admin logged in; claim is `pending` | Admin inspects proof on `claims.html`, sets National ID requirement, and clicks **Approve** (or **Reject**). | On Approve: claim `approved`, competing claims `rejected`, item `recovered`, pickup email sent. |

---

## 2. UML Class Diagram

Models the core domain entities, pure validation service (`Validators`), and REST controller (`LostFoundAPI`).

```mermaid
classDiagram
    class User {
        +int id
        +String name
        +String email
        +String passwordHash
        +String role
        +String universityId
        +String createdAt
        +safeUser() Object
    }

    class Session {
        +String token
        +int userId
        +String createdAt
    }

    class LostItem {
        +int id
        +String name
        +String category
        +String description
        +String locationFound
        +String ownerUniversityId
        +boolean requireNationalId
        +String status
        +String recordedAt
        +String recoveredAt
        +formatForRole(user) Object
    }

    class Claim {
        +int id
        +int itemId
        +int userId
        +String claimantUniversityId
        +String proofDescription
        +String submitTo
        +String status
        +String checkedBy
        +String reviewNote
        +String createdAt
        +String reviewedAt
    }

    class PickupEmail {
        +int id
        +int userId
        +int claimId
        +String toEmail
        +String subject
        +String body
        +String sentAt
    }

    class Validators {
        +hashPassword(password) String
        +verifyPassword(password, stored) boolean
        +validateItemInput(body, existing) Object
        +validateRegistrationInput(body) Object
        +evaluateCheckingSystem(submitTo, itemOwnerId, userUniId, now) Object
    }

    class LostFoundAPI {
        +register(req, res)
        +login(req, res)
        +getItems(req, res)
        +addItem(req, res)
        +updateItem(req, res)
        +recoverItem(req, res)
        +restoreItem(req, res)
        +submitClaim(req, res)
        +approveClaim(req, res)
        +rejectClaim(req, res)
        +sendPickupEmail(user, item, claimId, checkedBy) PickupEmail
        +getStats(req, res)
        +getHealth(req, res)
    }

    User "1" --> "0..*" Session : authenticates via
    User "1" --> "0..*" Claim : submits
    User "1" --> "0..*" PickupEmail : receives
    LostItem "1" --> "0..*" Claim : claimed in
    Claim "1" --> "0..1" PickupEmail : triggers
    LostFoundAPI ..> Validators : delegates validation and ID check
    LostFoundAPI --> User : manages
    LostFoundAPI --> LostItem : manages
    LostFoundAPI --> Claim : processes
    LostFoundAPI --> PickupEmail : dispatches
```

---

## 3. UML Sequence Diagrams

### 3.1 Sequence Diagram A — Automatic Checking System Match & Pickup Email

Shows what happens when a student claims an item that has their University ID recorded on it (e.g., *Item #1: Student ID Card*, `241001234`).

```mermaid
sequenceDiagram
    actor Student as Student (241001234)
    participant UI as Browser (claim-item.js)
    participant API as Express API (server.js)
    participant Check as Checking System (validators.js)
    participant DB as SQLite Database

    Student->>UI: Fill University ID + proof, select "Checking System", click Submit
    UI->>API: POST /api/items/1/claims (Bearer token)
    API->>DB: Verify session token & fetch Item #1
    DB-->>API: User(241001234) + Item(ownerUniversityId="241001234", requireNationalId=1)
    API->>Check: evaluateCheckingSystem("checking-system", "241001234", "241001234", now)
    Check-->>API: { status: "approved", checkedBy: "Checking System" }
    API->>DB: INSERT INTO claims (status = 'approved')
    API->>DB: UPDATE items SET status = 'recovered', recoveredAt = now
    API->>DB: Reject any other pending claims for Item #1
    API->>DB: INSERT INTO emails (Registrar Office pickup instructions + required IDs)
    API-->>UI: 201 Created { status: "approved", emailSent: true }
    UI-->>Student: Redirect to My Claims & Pickup Emails (shows official pickup email)
```

### 3.2 Sequence Diagram B — Unlabelled Item Claim & Manual Admin Approval

Shows what happens when an item has no ID written on it (e.g., *Item #3: Phone Charger*), so a Registrar Admin verifies the claimant's proof manually.

```mermaid
sequenceDiagram
    actor Claimant as Doctor / Student
    participant UI as Browser UI
    participant API as Express API (server.js)
    participant DB as SQLite Database
    actor Admin as Registrar Admin

    Claimant->>UI: Submit claim on unlabelled Item #3
    UI->>API: POST /api/items/3/claims
    API->>DB: INSERT INTO claims (status = 'pending', forwarded to Admin)
    API-->>UI: 201 Created { status: "pending", emailSent: false }

    Admin->>UI: Open Claims Review Board (claims.html)
    UI->>API: GET /api/claims & GET /api/stats (Admin Bearer token)
    API->>DB: Query pending claims & system counts
    DB-->>API: Pending claim details + proof description
    API-->>UI: Render pending claim card

    Admin->>UI: Tick "Require National ID" & click "Approve & Send Pickup Email"
    UI->>API: PATCH /api/claims/:id/approve { requireNationalId: true }
    API->>DB: UPDATE claims SET status = 'approved', checkedBy = 'Admin'
    API->>DB: UPDATE items SET status = 'recovered', requireNationalId = 1
    API->>DB: INSERT INTO emails (Registrar pickup email sent to claimant's bound email)
    API-->>UI: 200 OK { status: "approved", emailSent: true }
```

---

## 4. UML State Machine Diagrams

### 4.1 Lost Item Lifecycle (`items.status`)

```mermaid
stateDiagram-v2
    [*] --> Available : Admin records found item (POST /api/items)

    state "Available (Shown on Home & Search)" as Available
    state "Recovered (Soft-Removed to Archive)" as Recovered

    Available --> Available : Admin edits details (PUT /api/items/:id)
    Available --> Available : Claim rejected (Item stays open)
    Available --> Recovered : Checking System ID match
    Available --> Recovered : Admin approves pending claim
    Available --> Recovered : Admin clicks Mark as Recovered
    Recovered --> Available : Admin clicks Undo / Restore Recovery
```

### 4.2 Item Claim Lifecycle (`claims.status`)

```mermaid
stateDiagram-v2
    [*] --> Evaluating : User submits Claim Form

    state "Evaluating in Checking System" as Evaluating
    state "Pending Admin Review" as Pending
    state "Approved (Pickup Email Sent)" as Approved
    state "Rejected" as Rejected

    Evaluating --> Approved : Item has Owner ID and IDs match
    Evaluating --> Rejected : Item has Owner ID and IDs do NOT match
    Evaluating --> Pending : SubmitTo = Admin OR Item has no Owner ID

    Pending --> Approved : Registrar Admin approves claim
    Pending --> Rejected : Registrar Admin rejects claim
    Pending --> Rejected : Another competing claim on same item is approved

    Approved --> [*]
    Rejected --> [*]
```

---

## 5. Database Entity-Relationship (ER) Diagram

Represents the 5 relational tables inside `database.sqlite`.

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "has active"
    USERS ||--o{ CLAIMS : "submits"
    USERS ||--o{ EMAILS : "receives"
    ITEMS ||--o{ CLAIMS : "receives"
    CLAIMS ||--o| EMAILS : "generates"

    USERS {
        int id PK
        string name
        string email UK
        string passwordHash
        string role
        string universityId UK
        string createdAt
    }

    SESSIONS {
        string token PK
        int userId FK
        string createdAt
    }

    ITEMS {
        int id PK
        string name
        string category
        string description
        string locationFound
        string ownerUniversityId
        int requireNationalId
        string status
        string recordedAt
        string recoveredAt
    }

    CLAIMS {
        int id PK
        int itemId FK
        int userId FK
        string claimantUniversityId
        string proofDescription
        string submitTo
        string status
        string checkedBy
        string reviewNote
        string createdAt
        string reviewedAt
    }

    EMAILS {
        int id PK
        int userId FK
        int claimId FK
        string toEmail
        string subject
        string body
        string sentAt
    }
```

---

## 6. System Architecture & CI/CD Deployment Diagram

Shows both the runtime client-server architecture and the automated GitHub Actions testing & deployment pipeline.

```mermaid
flowchart LR
    subgraph Client["Client Tier (Browser)"]
        Pages["11 HTML Pages + CSS + Vanilla JS (public/)"]
    end

    subgraph Server["Application & Persistence Tier (Cloud Host / Docker)"]
        Express["Express REST API (server.js)"]
        Domain["Pure Domain & Validation Module (validators.js)"]
        SQLite[("SQLite Database (database.sqlite)")]
    end

    subgraph DevOps["GitHub Feature-First & CI/CD Pipeline"]
        Branch["Feature Branch & Pull Request"]
        CI["GitHub Actions Job 1: Build and test (42 tests)"]
        CD["GitHub Actions Job 2: Deploy live application"]
    end

    Pages -- "JSON REST + Bearer Token" --> Express
    Express --> Domain
    Express -- "Prepared SQL (?)" --> SQLite

    Branch -- "PR + Teammate Review" --> CI
    CI -- "Merge to main" --> CD
    CD -- "Deploy Webhook & /api/health Check" --> Express
```
