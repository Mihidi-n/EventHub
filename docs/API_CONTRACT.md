# EventHub API Contract

> The frontend is already written against this contract (`client/src/services/index.js` + `client/src/mock/api.js`).
> **If you must change a path, field name or response shape, tell the group and update this file + the service file in the same Pull Request.**
> **If you add a new endpoint, add it to this file in the same Pull Request.**

* Base URL: `/api` (the Vite dev server and nginx proxy it to the Node server on port 5000)
* Auth: `Authorization: Bearer <JWT>` header. Login/register return `{ token, user }`.
* Roles: `attendee`, `organiser` (business organiser), `admin`
* Errors: HTTP status + `{ "message": "Human readable text" }` (the UI shows `message` directly)
* Dates are strings `YYYY-MM-DD`; times `HH:mm`; timestamps are ISO strings (`createdAt` from Mongoose).
* IDs are Mongo `_id` strings.
* "populated" means `.populate()` so the UI gets the nested object, not just an id.

Legend: 🔓 public · 🔑 any logged-in user · 🅰 attendee · 🅾 organiser · 🛡 admin

**Tags:** **[NEW]** = endpoint or field added after the first version of this contract. The route stub files do not contain these yet, so the owner adds them. **[CHANGED]** = an existing item that now behaves differently.

---

## What changed in this version (quick list)

| Owner | Change |
|---|---|
| Member 1 | **[NEW]** `PUT /users/me/password`, `DELETE /users/me` |
| Member 2 | **[NEW]** `DELETE /admin/businesses/:id`; optional logo upload `POST /businesses/me/logo` + `GET /businesses/:id/logo` |
| Member 3 | **[NEW]** event field `soldOut`; `PATCH /admin/events/:id/flags` |
| Member 4 | **[NEW]** Deals (`/deals`, `/admin/deals...`); **[NEW]** `GET /dashboard/organiser` and `GET /dashboard/admin` |
| Member 5 | **[NEW]** `GET /events/:eventId/ticket-stats` |
| Member 6 | **[NEW]** `PATCH /admin/bookings/:id/status`, `DELETE /admin/bookings/:id` |
| Member 7 | **[NEW]** `POST /admin/notifications` (announcements); **[CHANGED]** admins may delete any notification |

---

## Member 1 - User / Auth  (`routes/auth.routes.js` is DONE as a working base, `routes/users.routes.js` is TODO)
| Method & path | Who | Body | Returns |
|---|---|---|---|
| POST `/auth/register` | 🔓 | `{fullName,email,phone,password}` | `{token,user}` role forced to `attendee` |
| POST `/auth/business/register` | 🔓 | same | `{token,user}` role forced to `organiser` |
| POST `/auth/login` | 🔓 | `{email,password}` | `{token,user}`; 403 if the account is not an attendee |
| POST `/auth/business/login` | 🔓 | same | `{token,user}`; 403 if not organiser |
| POST `/auth/admin/login` | 🔓 | same | `{token,user}`; 403 if not admin |
| GET `/auth/me` | 🔑 | - | `user` |
| PUT `/users/me` | 🔑 | `{fullName,email,phone}` | updated `user`. Email must be unique. Never changes role or status |
| PUT `/users/me/password` **[NEW]** | 🔑 | `{currentPassword,newPassword}` | `{ok:true}`. 400 if the current password is wrong or the new one is weak |
| DELETE `/users/me` **[NEW]** | 🔑 | - | `{deactivated:true}`. Sets `status:"inactive"`, never erases the user |
| GET `/admin/users` | 🛡 | - | `[user]` |
| PATCH `/admin/users/:id/status` | 🛡 | `{status:"active"\|"inactive"}` | `user`. An admin cannot deactivate themselves or another admin |
| PUT `/admin/users/:id` | 🛡 | `{fullName,phone}` | `user` |

`user = { _id, fullName, email, phone, role, status, createdAt }` (never the password/hash)

## Member 2 - Business  (`routes/businesses.routes.js`)
| Method & path | Who | Body | Returns |
|---|---|---|---|
| GET `/businesses/me` | 🅾 | - | `business` or `null` |
| PUT `/businesses/me` | 🅾 | `{name,description,contactEmail,contactNumber,address,logoUrl?,submit?}` | `business`. Creates if missing. `submit:true` (or editing a rejected business) → status `pending` + notify admins. Editing an approved business keeps it approved |
| GET `/admin/businesses` | 🛡 | - | `[business]` with `owner` populated `{_id,fullName,email}` |
| PATCH `/admin/businesses/:id/approve` | 🛡 | - | `business` (+ notify owner) |
| PATCH `/admin/businesses/:id/reject` | 🛡 | `{reason}` | `business` (+ notify owner). Empty reason → "Does not meet our requirements." |
| DELETE `/admin/businesses/:id` **[NEW]** | 🛡 | - | `{deleted:true}`. 400 with a clear message if the business has events |
| POST `/businesses/me/logo` **[NEW, optional]** | 🅾 | multipart field `logo` (png/jpg/webp, max 2 MB) | `{logoUrl}` (= `/api/businesses/<id>/logo`) |
| GET `/businesses/:id/logo` **[NEW, optional]** | 🔓 | - | the image bytes with the right `Content-Type` |

`business = { _id, owner, name, description, contactEmail, contactNumber, address, logoUrl, status: pending\|approved\|rejected, rejectionReason, submittedAt }`

## Member 3 - Event  (`routes/events.routes.js`)
| Method & path | Who | Notes |
|---|---|---|
| GET `/events` | 🔓 | **Only `published` + date ≥ today.** Query: `search, category (id or slug), location (city), date (from), minPrice, maxPrice (vs. the event's lowest ticket price), featured, popular, thisMonth, sort (date\|price), page, limit`. Returns `{data:[event], total, page, pages}` |
| GET `/events/locations` | 🔓 | `["Colombo","Jaffna",...]` distinct cities of published upcoming events (feeds the Explore location dropdown; declare **before** `/events/:id`) |
| GET `/events/mine` | 🅾 | `[event]` of my business (declare **before** `/events/:id`) |
| GET `/events/:id` | 🔓 | `event` + `ticketTypes` (active). Drafts/unpublished only visible to owner/admin (others get 404) |
| POST `/events` | 🅾 | `{title,description,category,date,startTime,endTime,location,imageUrl,status:"draft"\|"published"}`. The category must exist and be active. **Publishing needs an approved business (enforce in backend)** |
| PUT `/events/:id` | 🅾 | same fields; owner only; cancelled/completed events cannot be edited |
| PATCH `/events/:id/status` | 🅾🛡 | `{status}`. Allowed: draft→published/cancelled, published→unpublished/cancelled, unpublished→published/cancelled. Cancel → notify attendees who have a booking |
| DELETE `/events/:id` | 🅾 | `{archived:true}` if bookings exist (status→unpublished) else `{deleted:true}` |
| GET `/admin/events` | 🛡 | `[event]` all statuses |
| PATCH `/admin/events/:id/flags` **[NEW]** | 🛡 | `{featured,popular}` (booleans) → `event`. Controls the Home hero and Featured sections |

`event = { _id, title, shortDescription, description, date, startTime, endTime, location, imageUrl, status, featured, popular, createdAt, category:{_id,name,slug}, business:{_id,name,description,contactEmail,logoUrl,status}, minPrice, ticketsAvailable, ticketsSold, soldOut, ticketTypes? }`

* `minPrice`, `ticketsAvailable`, `ticketsSold` are computed from the event's TicketType records.
* **`soldOut` [NEW]** (boolean): `true` when the event has at least one **active** ticket type and **every** active ticket type has `availableQuantity === 0`. Return it on `GET /events` and `GET /events/:id`. The event cards and the event page use it for the green "Available" / red "Sold out" badge and the Sold Out button.
* Status is one of `draft | published | unpublished | cancelled | completed`.

## Member 4 - EventCategory, Deals and Dashboard numbers

### Categories  (`routes/categories.routes.js` - reference implementation exists, make it stronger)
| Method & path | Who | Returns |
|---|---|---|
| GET `/categories` (`?all=true` admin) | 🔓 | `[category]` |
| POST `/categories` | 🛡 | `{name,description}` → category. Name unique ignoring case (409 on duplicate) |
| PUT `/categories/:id` | 🛡 | category. **Never change `slug` on rename** |
| PATCH `/categories/:id/active` | 🛡 | `{isActive}` → category |
| DELETE `/categories/:id` | 🛡 | `{deleted:true}`; 400 if used by events |

`category = { _id, name, slug, description, isActive, eventCount }`

### Deals **[NEW]**  (`routes/deals.routes.js`, `models/Deal.js`, mount with one line in `routes/index.js`)
Display only. A deal does **not** change prices at checkout.

| Method & path | Who | Body | Returns |
|---|---|---|---|
| GET `/deals` | 🔓 | - | `[deal]` active and not expired (`expiresAt` empty or in the future), newest first |
| GET `/admin/deals` | 🛡 | - | `[deal]` all |
| POST `/admin/deals` | 🛡 | `{title,off,text,code,imageUrl,expiresAt?}` | `deal` (201) |
| PUT `/admin/deals/:id` | 🛡 | same | `deal` |
| PATCH `/admin/deals/:id/active` | 🛡 | `{isActive}` | `deal` |
| DELETE `/admin/deals/:id` | 🛡 | - | `{deleted:true}` |

`deal = { _id, title, off, text, code, imageUrl, isActive, expiresAt }`
(`off` is the label shown on the card, e.g. `"20% OFF"`. The Home page currently reads `id` and `image` from `config.js`; when it switches to this API it must use `_id` and `imageUrl`.)

### Dashboard numbers **[NEW]**  (`routes/dashboard.routes.js`, mount with one line in `routes/index.js`)
Use Mongoose aggregation. Count only **confirmed** bookings for `bookings`, `ticketsSold` revenue and `estRevenue`.

| Method & path | Who | Returns |
|---|---|---|
| GET `/dashboard/organiser` | 🅾 | see below |
| GET `/dashboard/admin` | 🛡 | see below |

```json
// GET /dashboard/organiser
{
  "totalEvents": 0, "publishedEvents": 0, "bookings": 0,
  "ticketsSold": 0, "remainingTickets": 0, "estRevenue": 0,
  "upcomingEvents": [ { "_id": "", "title": "", "imageUrl": "", "date": "", "status": "", "ticketsSold": 0, "ticketsTotal": 0 } ],
  "recentBookings": [ { "_id": "", "reference": "", "quantity": 0, "totalAmount": 0, "createdAt": "",
                        "attendee": { "fullName": "" }, "ticketType": { "name": "" }, "event": { "title": "" } } ]
}
```
`upcomingEvents` = published/draft events from today onward, soonest first, **max 5**. `recentBookings` = newest first, **max 5**. `remainingTickets` counts active ticket types of **published** events.

```json
// GET /dashboard/admin
{
  "users": 0, "businesses": 0, "pendingBusinesses": 0,
  "events": 0, "publishedEvents": 0, "bookings": 0,
  "pendingBusinessList": [ { "_id": "", "name": "", "contactEmail": "", "owner": { "fullName": "" } } ],
  "recentUsers":  [ { "_id": "", "fullName": "", "email": "", "role": "", "createdAt": "" } ],
  "recentEvents": [ { "_id": "", "title": "", "imageUrl": "", "date": "", "status": "", "createdAt": "", "business": { "name": "" } } ]
}
```
`pendingBusinessList` max 5, `recentUsers` max 5, `recentEvents` max 4.

## Member 5 - TicketType  (`routes/tickets.routes.js`)
| Method & path | Who | Body / Returns |
|---|---|---|
| GET `/events/:eventId/tickets` | 🔓 | `[ticket]` (public: active only; owner/admin: all) with `soldQuantity` |
| POST `/events/:eventId/tickets` | 🅾 | `{name,price,totalQuantity}` → ticket (`availableQuantity = totalQuantity`). Event must belong to my business; name unique within the event |
| PUT `/tickets/:id` | 🅾 | same; **reject if `totalQuantity` < sold**; `availableQuantity = total - sold` |
| DELETE `/tickets/:id` | 🅾 | `{deactivated:true}` if sold>0 else `{deleted:true}` |
| PATCH `/tickets/:id/active` | 🅾 | `{isActive}` → ticket |
| GET `/events/:eventId/ticket-stats` **[NEW]** | 🅾 | `[ { ticketTypeId, name, sold, revenue } ]`. `revenue` = sum of `totalAmount` of **confirmed** bookings for that ticket type |

`ticket = { _id, event, name, description, price, totalQuantity, availableQuantity, soldQuantity, isActive }`

After every create / update / delete / active change, send the live update (see the Socket.IO section).

## Member 6 - Booking  (`routes/bookings.routes.js`)
| Method & path | Who | Notes |
|---|---|---|
| POST `/bookings` | 🅰 | `{eventId,ticketTypeId,quantity}` → booking. Quantity is an integer 1 to 10. **Atomic stock update** (see below). Total is calculated on the server. Simulated payment, notify attendee + organiser, emit `tickets:updated` |
| GET `/bookings/mine` | 🅰 | `[booking]` populated, newest first |
| GET `/bookings/organiser` | 🅾 | bookings of my events (declare **before** `/bookings/:id`) |
| GET `/bookings/:id` | 🔑 | attendee: own only; organiser: bookings of own events; admin: any; others 404 |
| PATCH `/bookings/:id/cancel` | 🅰 | restores stock, notifies, emits `tickets:updated`; not for past events or already-cancelled bookings |
| GET `/admin/bookings` | 🛡 | all |
| PATCH `/admin/bookings/:id/status` **[NEW]** | 🛡 | `{status:"pending"\|"confirmed"\|"cancelled"}` → booking. Allowed: pending→confirmed, pending→cancelled, confirmed→cancelled. Moving to `cancelled` restores the stock |
| DELETE `/admin/bookings/:id` **[NEW]** | 🛡 | `{deleted:true}`. **Only a cancelled booking can be deleted** (otherwise 400) |

`booking = { _id, reference, quantity, totalAmount, status: pending\|confirmed\|cancelled, createdAt, event:{_id,title,date,startTime,location,imageUrl,business:{_id,name}}, ticketType:{_id,name,price}, attendee:{_id,fullName,email,phone} }`

**Overselling guard** (the backend is the source of truth):
```js
const t = await TicketType.findOneAndUpdate(
  { _id: ticketTypeId, event: eventId, isActive: true, availableQuantity: { $gte: quantity } },
  { $inc: { availableQuantity: -quantity } }, { new: true });
if (!t) throw new HttpError(400, 'Not enough tickets available');
```

## Member 7 - Notification + Socket.IO  (`routes/notifications.routes.js`, `sockets/index.js`, `utils/notify.js`)
| Method & path | Who | Returns |
|---|---|---|
| GET `/notifications/mine` | 🔑 | `[notification]` newest first (max 100) |
| PATCH `/notifications/read-all` | 🔑 | `{ok:true}` (declare **before** `/:id/read`) |
| PATCH `/notifications/:id/read` | 🔑 | notification (must be mine, else 404) |
| DELETE `/notifications/:id` | 🔑 | `{deleted:true}`. **[CHANGED]** an admin may delete **any** notification (the admin page uses this endpoint) |
| GET `/admin/notifications` | 🛡 | `[notification]` with `recipient` populated `{_id,fullName}` |
| POST `/admin/notifications` **[NEW]** | 🛡 | `{title,message,audience:"all"\|"attendee"\|"organiser"}` → `{sent:<number of users>}`. Creates one notification (type `system`) for each **active** user in the audience and pushes each one live |

`notification = { _id, recipient, title, message, type: booking\|event\|business\|system, isRead, relatedEvent, relatedBooking, createdAt }`

### Socket.IO events (server → client)
| Event | Payload | Sent to |
|---|---|---|
| `notification:new` | a notification document | the recipient only (`emitToUser`) |
| `tickets:updated` | `{eventId, ticketTypes:[ticket]}` (active ticket types) | everyone connected (`emitToAll`) - event pages update live |
| `presence:count` **[NEW, optional]** | `{online:<number>}` | admins (`emitToRole('admin', ...)`) |

The client connects with `io({ auth: { token } })`. The server verifies the JWT in `sockets/index.js` and refuses deactivated users.
The helper `utils/notify.js` saves the notification **and** emits it. Use it everywhere a notification is created.
`tickets:updated` is sent by Member 5 (ticket changes) and Member 6 (bookings and cancellations). Both use the same payload, so neither needs to wait for the other:
```js
const ticketTypes = await TicketType.find({ event: eventId, isActive: true });
emitToAll('tickets:updated', { eventId, ticketTypes });
```