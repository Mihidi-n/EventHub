# Member 7 — setup and demonstration

## How to merge

The full project is a copy of EventHub-main with the notification module implemented. If your group has updated its GitHub repository since the supplied ZIP, use the separate patch archive or review the changed-file manifest. Copy only the notification files and the Member 7 sections of shared files; do not replace the other members' newer code.

## Windows PowerShell (actual backend, not mock)

In your EventHub project root:

```powershell
docker compose up -d mongo
cd server
npm ci
Copy-Item .env.example .env
notepad .env
```

Set a long random JWT_SECRET in the server .env. Keep its MONGO_URI pointing to the local MongoDB (for example mongodb://localhost:27017/eventhub). If this is a fresh, disposable demo database only, initialise demo records:

```powershell
npm run seed
npm run dev
```

The seed script deletes existing demo database records. Do not run it against a database containing important data.

In a second PowerShell terminal:

```powershell
cd client
npm ci
$env:VITE_USE_MOCK="false"
npm run dev
```

Open http://localhost:5173. Separate browser profiles or an incognito window are needed for different simultaneous accounts because normal tabs share localStorage.

- Admin: /admin/login (admin@eventhub.lk / Admin@123).
- Attendee: /login (attendee@demo.com / Demo@123).
- Organiser: /business/login (business@demo.com / Demo@123).

These are existing project demo accounts, not production credentials.

## Demonstration steps

1. Log in with different browser profiles as admin, attendee and organiser.
2. Open /admin/notifications, /attendee/notifications and /business/notifications.
3. As admin select New announcement, choose Attendees only, enter title/message and send.
4. Verify the attendee immediately receives a toast, an increased unread count and a new persisted row. The organiser should not receive it.
5. Send an organiser-only announcement and an All active users announcement.
6. Mark one notification as read, then mark all as read. Refresh and verify the state persists.
7. Delete a notification as its owner, and delete another user's notification as admin. The affected connected inbox should update.
8. Keep the attendee page open, stop the backend process, then restart it. Confirm the socket reconnects and a new announcement arrives without refreshing the browser.
9. Use the admin My inbox tab to mark or delete the administrator's own notification records.

Other modules in the original project still contain incomplete endpoints; navigate directly to the notification pages when necessary. Notification routes do not depend on those placeholder routes.

## Reproduce automated integration tests

With MongoDB running, install client and server dependencies as above. The client dependency supplies the real socket.io-client used by the test.

```powershell
cd server
$env:TEST_MONGO_URI="mongodb://127.0.0.1:27017"
node --test tests/notifications.integration.test.js
```

The test creates a uniquely named temporary database with real fixture records. It drops only that temporary database at the end; no existing application data is seeded or removed by this test. Do not point it at an unauthorised MongoDB server.

To build the real-mode frontend:

```powershell
cd client
$env:VITE_USE_MOCK="false"
npm run build
```

## Integration contract for teammates

After a successful booking, event update, business approval or other relevant operation:

```js
const notify = require('../utils/notify');
await notify(userId, {
  title: 'Booking confirmed',
  message: 'Your booking has been confirmed.',
  type: 'booking',
  relatedBooking: bookingId,
  relatedEvent: eventId
});
```

The helper persists before emitting, so offline users still receive the record on reconnect. Keep existing public ticket events using emitToAll('tickets:updated', payload) as agreed. Never broadcast private notifications to all sockets.
