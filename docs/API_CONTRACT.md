# EventHub API Contract

> The frontend is already written against this contract (`client/src/services/index.js` + `client/src/mock/api.js`).
> **If you must change a path, field name or response shape, tell the group and update this file + the service file in the same PR.**

* Base URL: `/api` (Vite dev server and nginx proxy it to the Node server on port 5000)
* Auth: `Authorization: Bearer <JWT>` header. Login/register return `{ token, user }`.
* Roles: `attendee`, `organiser` (business organiser), `admin`
* Errors: HTTP status + `{ "message": "Human readable text" }` (the UI shows `message` directly)
* Dates are strings `YYYY-MM-DD`; times `HH:mm`; timestamps are ISO strings (`createdAt` from Mongoose).
* IDs are Mongo `_id` strings.
* "populated" means `.populate()` so the UI gets the nested object, not just an id.

Legend: 🔓 public · 🔑 any logged-in user · 🅰 attendee · 🅾 organiser · 🛡 admin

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
| PUT `/users/me` | 🔑 | `{fullName,email,phone}` | updated `user` |
| GET `/admin/users` | 🛡 | - | `[user]` |
| PATCH `/admin/users/:id/status` | 🛡 | `{status:"active"\|"inactive"}` | `user` |
| PUT `/admin/users/:id` | 🛡 | `{fullName,phone}` | `user` |

`user = { _id, fullName, email, phone, role, status, createdAt }` (never the password/hash)

## Member 2 - Business  (`routes/businesses.routes.js`)
| Method & path | Who | Body | Returns |
|---|---|---|---|
| GET `/businesses/me` | 🅾 | - | `business` or `null` |
| PUT `/businesses/me` | 🅾 | `{name,description,contactEmail,contactNumber,address,logoUrl?,submit?}` | `business`. Creates if missing. `submit:true` (or editing a rejected business) → status `pending` + notify admins |
| GET `/admin/businesses` | 🛡 | - | `[business]` with `owner` populated `{_id,fullName,email}` |
| PATCH `/admin/businesses/:id/approve` | 🛡 | - | `business` (+ notify owner) |
| PATCH `/admin/businesses/:id/reject` | 🛡 | `{reason}` | `business` (+ notify owner) |

`business = { _id, owner, name, description, contactEmail, contactNumber, address, logoUrl, status: pending\|approved\|rejected, rejectionReason, submittedAt }`

## Member 3 - Event  (`routes/events.routes.js`)
| Method & path | Who | Notes |
|---|---|---|
| GET `/events` | 🔓 | **Only `published` + date ≥ today.** Query: `search, category (id or slug), location (city), date (from), minPrice, maxPrice (vs. the event's lowest ticket price), featured, popular, thisMonth, sort (date\|price), page, limit`. Returns `{data:[event], total, page, pages}` |
| GET `/events/locations` | 🔓 | `["Colombo","Jaffna",...]` distinct cities of published upcoming events (feeds the Explore location dropdown; declare **before** `/events/:id`) |
| GET `/events/mine` | 🅾 | `[event]` of my business (declare **before** `/events/:id`) |
| GET `/events/:id` | 🔓 | `event` + `ticketTypes` (active). Drafts/unpublished only visible to owner/admin |
| POST `/events` | 🅾 | `{title,description,category,date,startTime,endTime,location,imageUrl,status:"draft"\|"published"}`. **Publishing needs an approved business (enforce in backend)** |
| PUT `/events/:id` | 🅾 | same fields; owner only |
| PATCH `/events/:id/status` | 🅾🛡 | `{status}`; cancel → notify attendees |
| DELETE `/events/:id` | 🅾 | `{archived:true}` if bookings exist (status→unpublished) else `{deleted:true}` |
| GET `/admin/events` | 🛡 | `[event]` all statuses |

`event = { _id, title, shortDescription, description, date, startTime, endTime, location, imageUrl, status, featured, popular, createdAt, category:{_id,name,slug}, business:{_id,name,description,contactEmail,logoUrl,status}, minPrice, ticketsAvailable, ticketsSold, ticketTypes? }`
(`minPrice`, `ticketsAvailable`, `ticketsSold` are computed from TicketType.)

## Member 4 - EventCategory  (`routes/categories.routes.js` - reference implementation DONE, improve it)
| Method & path | Who | Returns |
|---|---|---|
| GET `/categories` (`?all=true` admin) | 🔓 | `[category]` |
| POST `/categories` | 🛡 | `{name,description}` → category |
| PUT `/categories/:id` | 🛡 | category |
| PATCH `/categories/:id/active` | 🛡 | `{isActive}` → category |
| DELETE `/categories/:id` | 🛡 | `{deleted:true}`; 400 if used by events |

`category = { _id, name, slug, description, isActive, eventCount }`

## Member 5 - TicketType  (`routes/tickets.routes.js`)
| Method & path | Who | Body / Returns |
|---|---|---|
| GET `/events/:eventId/tickets` | 🔓 | `[ticket]` (public: active only; owner: all) |
| POST `/events/:eventId/tickets` | 🅾 | `{name,price,totalQuantity}` → ticket (`availableQuantity = totalQuantity`) |
| PUT `/tickets/:id` | 🅾 | same; **reject if `totalQuantity` < sold**; `availableQuantity = total - sold` |
| DELETE `/tickets/:id` | 🅾 | `{deactivated:true}` if sold>0 else `{deleted:true}` |
| PATCH `/tickets/:id/active` | 🅾 | `{isActive}` |

`ticket = { _id, event, name, description, price, totalQuantity, availableQuantity, soldQuantity, isActive }`

## Member 6 - Booking  (`routes/bookings.routes.js`)
| Method & path | Who | Notes |
|---|---|---|
| POST `/bookings` | 🅰 | `{eventId,ticketTypeId,quantity}` → booking. **Atomic stock update** (see below), simulated payment, notify attendee + organiser, emit `tickets:updated` |
| GET `/bookings/mine` | 🅰 | `[booking]` populated |
| GET `/bookings/organiser` | 🅾 | bookings of my events (declare before `/:id`) |
| GET `/bookings/:id` | 🔑 | attendee can read only their own |
| PATCH `/bookings/:id/cancel` | 🅰 | restores stock, notifies, emits `tickets:updated`; not for past events |
| GET `/admin/bookings` | 🛡 | all |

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
| GET `/notifications/mine` | 🔑 | `[notification]` newest first |
| PATCH `/notifications/read-all` | 🔑 | `{ok:true}` (declare **before** `/:id/read`) |
| PATCH `/notifications/:id/read` | 🔑 | notification (must be mine) |
| DELETE `/notifications/:id` | 🔑 | `{deleted:true}` |
| GET `/admin/notifications` | 🛡 | `[notification]` with `recipient` populated `{_id,fullName}` |

`notification = { _id, recipient, title, message, type: booking\|event\|business\|system, isRead, relatedEvent, relatedBooking, createdAt }`

### Socket.IO events (server → client)
| Event | Payload | Sent to |
|---|---|---|
| `notification:new` | a notification document | the recipient only (`emitToUser`) |
| `tickets:updated` | `{eventId, ticketTypes:[ticket]}` | everyone connected (`emitToAll`) - event page updates live |

The client connects with `io({ auth: { token } })`. The server verifies the JWT in `sockets/index.js`.
Helper `utils/notify.js` saves the notification **and** emits it - use it everywhere a notification is created.
