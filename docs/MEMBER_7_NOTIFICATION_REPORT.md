# Member 7 — Notification management and real-time delivery

## 1. Objective and individual contribution

The notification subsystem enables attendees, business organisers and administrators to receive persistent platform updates. The implementation supports notification creation by authorised server-side business operations and administrator announcements, provides a role-secured inbox, allows users to mark their own notifications as read or delete them, and allows administrators to review and delete platform-wide records. Socket.IO provides immediate delivery without a page refresh.

The notification module is separate from event, ticket and booking business logic. Other contributors call the server-side `notify(recipientId, data)` utility after a relevant domain operation succeeds. This preserves their existing API and avoids introducing public notification-creation endpoints.

## 2. Design and data model

The Mongoose Notification schema contains a recipient reference to User, title, message, type (booking, event, business or system), isRead, optional related event and booking references, and createdAt/updatedAt timestamps. Each record is associated with one recipient, even when an announcement is addressed to multiple users. This permits independent read and deletion states.

The schema trims text and limits the title to 120 and the message to 1,000 characters. Compound indexes support recipient-specific date-ordered retrieval and unread-record updates. A date index supports the admin list. The personal list returns at most 100 records, newest first; mark-all-read updates every unread notification owned by the requesting user, including older records.

## 3. REST API

All endpoint paths below are relative to /api.

| Method | Path | Authorisation | Function |
|---|---|---|---|
| GET | /notifications/mine | Authenticated active account | Return latest 100 own notifications |
| PATCH | /notifications/:id/read | Owner only | Mark a specific record read |
| PATCH | /notifications/read-all | Authenticated active account | Mark all owned unread records read |
| DELETE | /notifications/:id | Owner or admin | Delete the record |
| GET | /admin/notifications | Admin only | List all with recipient name populated |
| POST | /admin/notifications | Admin only | Create and deliver announcement to active accounts in selected audience |

The admin announcement request accepts title, message and audience, where audience is all, attendee or organiser. The value all includes active administrators. It returns HTTP 201 with the number of notifications created. Invalid titles, messages and audiences return HTTP 400. Unauthenticated requests receive HTTP 401; unauthorised role access receives HTTP 403. Requests for notifications not owned by the requester return HTTP 404, except where explicitly permitted for an administrator.

The route implements database filters on both resource identity and recipient identity to avoid insecure direct object reference. The client never determines authorisation merely by hiding a button.

## 4. Real-time design

1. An event or admin action invokes notify() on the server.
2. MongoDB persists the Notification document with isRead=false.
3. Only after successful persistence, the server emits notification:new into the recipient's user-specific Socket.IO room.
4. The notification provider deduplicates the received ID, updates the inbox/unread count, displays a notification toast and synchronises its list.
5. The admin table receives a content-free invalidation event and retrieves its authorised data over REST.
6. When a user marks a record read or deletes it, the recipient room receives a content-free change event. A connected session refreshes its inbox.
7. Socket.IO automatically retries interrupted connections. On a successful reconnect, the provider re-fetches the inbox from MongoDB to recover records written while offline.

The socket handshake verifies the JWT and retrieves the account's current role and activation state using MongoDB. Room membership is assigned server-side; clients cannot request arbitrary room membership. Bad tokens and inactive accounts are refused. The configured origins are checked. A socket is disconnected when its token expires.

## 5. User interfaces

- Attendee and organiser pages reuse a shared notification list. Users can filter unread records, mark one or all as read, remove notifications and navigate to related bookings or events.
- The notification bell displays unread count and previews the five newest items. It supports keyboard dismissal and reports failed requests instead of silently ignoring them.
- Administrators have a platform-wide searchable, filterable list, a personal inbox and a form for announcements to all users, attendees or organisers.
- The notification service calls the real REST endpoints when VITE_USE_MOCK=false. Mock mode remains available for independent front-end demonstration.

## 6. Integration and testing

The automated integration suite uses the real Express application, a real MongoDB 7.0.14 server, Mongoose, signed JWTs and genuine Socket.IO clients. The suite creates independent attendee, organiser, administrator and inactive-account fixtures in a uniquely named isolated test database, then removes only that database. It does not modify the application database.

| Test scenario | Observed result |
|---|---|
| Authentication and role permissions (REST) | Pass |
| Socket rejection for missing/invalid credentials and inactive users | Pass |
| Persist an unread record before private live delivery | Pass |
| Recipient-only inbox, ordering and populated admin results | Pass |
| Owner-only read and mark-all, persisted in MongoDB | Pass |
| Own deletion, denied foreign deletion, authorised admin deletion and change signal | Pass |
| Announcement validation and all three audiences, excluding inactive accounts | Pass |
| Socket reconnect after server restart and recovery of offline records | Pass |
| Inbox limit and read-all across more than 100 records | Pass |

All nine integration scenarios passed (10 tests counted by Node's runner including the parent suite). The real-API frontend Vite production build passed. Server JavaScript syntax checks passed. A real-browser smoke test using isolated admin, attendee and organiser sessions also passed: the administrator could send an attendee-only announcement; the attendee immediately saw the toast, unread badge and inbox entry; the organiser did not receive it. Mark-all-read and the admin personal inbox were verified. Screenshots and execution output are included in docs/member7-evidence. The browser test did not independently repeat every API permission and restart scenario; the integration tests cover those behaviours.

## 7. Limitations and next steps

This is a functional single-server implementation, not a distributed notification delivery service. It delivers persistent in-app notifications, not browser push notifications when the page is closed. Offline items appear on reconnect; they do not automatically replay a toast for every missed item. The visible unread count is calculated from the latest 100 notifications. In a larger production system, introduce an unread-count endpoint, server-side admin pagination and a durable announcement queue with idempotency and retry handling. A bulk announcement is not a multi-document transaction, so a database error during delivery may leave some recipients already notified; administrators should inspect sent records before retrying. Reconnecting sockets recheck account state, but immediate revocation of an already-connected user upon deactivation would require coordination with the account-management module. Other group members' event, ticket, booking and user operations must call notify() when their own implementations are complete.

## 8. Evidence and reproducibility

Run the included integration test with a disposable local MongoDB server. See MEMBER_7_SETUP.md for Windows PowerShell commands and the manual demonstration procedure. The test log included with the delivery provides the actual observed outcomes.
