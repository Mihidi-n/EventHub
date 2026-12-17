# Database design (MongoDB + Mongoose)

Database name: **eventhub** - 7 collections. Models are already written in `server/src/models/`.
You do **not** need to create anything by hand: Mongoose creates collections on first write. Run `npm run seed` for demo data.

```
User ───────────< Business (owner) ──────< Event >────── EventCategory
 │                                           │
 │ (attendee)                                ├──────< TicketType
 │                                           │
 ├──────────────< Booking >──────────────────┘ (event + ticketType)
 └──────────────< Notification (recipient)
```

| Collection | Key fields | Relations / notes |
|---|---|---|
| **users** | fullName, email (unique), phone, passwordHash (bcrypt, `select:false`), role, status | role: attendee/organiser/admin |
| **businesses** | owner→User (unique), name, description, contactEmail, contactNumber, address, status, rejectionReason, submittedAt | one business per organiser |
| **eventcategories** | name (unique), slug (unique), description, isActive | slug drives the icon/image on the frontend |
| **events** | business→Business, category→EventCategory, title, description, date, startTime, endTime, location, imageUrl, status, featured, popular | text index on title/location for search |
| **tickettypes** | event→Event, name, price, totalQuantity, availableQuantity, isActive | `sold = total - available` (virtual `soldQuantity`) |
| **bookings** | reference (unique), attendee→User, event→Event, ticketType→TicketType, quantity (1-10), totalAmount, status, paymentStatus | payment is simulated - no card data |
| **notifications** | recipient→User, title, message, type, isRead, relatedEvent, relatedBooking | pushed live through Socket.IO |

### Rules that live in the BACKEND
1. Only an **approved** business can publish an event.
2. Organisers can only touch **their own** business, events, tickets and bookings.
3. `availableQuantity` is changed only with an atomic `$inc` + `$gte` filter (prevents overselling).
4. Prefer soft delete (status change / `isActive:false`) when other records reference the document.
5. Passwords are hashed with bcrypt; the role is never read from the request body on register.

### Viewing the data
* **MongoDB Compass** (GUI): connect to `mongodb://localhost:27017` → database `eventhub`.
* Or `docker compose --profile tools up -d` → mongo-express at http://localhost:8081.
