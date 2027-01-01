import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { bookingService } from '../../services';
import useAsync from '../../hooks/useAsync';
import {
  DataState,
  DataTable,
  EmptyState,
  Modal,
  PageHeader,
  StatusBadge,
} from '../../components/UI';
import {
  fmtDate,
  fmtDateTime,
  fmtMoney,
} from '../../utils/format';

export function BookingsTable({ load, admin }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const s = useAsync(load, [refreshKey]);

  const [q, setQ] = useState('');
  const [ev, setEv] = useState('');
  const [st, setSt] = useState('');
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  // Only admins can use management controls
  const canManage =
    admin &&
    typeof bookingService.adminSetStatus === 'function' &&
    typeof bookingService.adminRemove === 'function';

  // Change booking status
  async function changeStatus(status) {
    if (!canManage || !sel || busy) return;

    const confirmed = window.confirm(
      `Are you sure you want to change booking ${sel.reference} to ${status}?`
    );

    if (!confirmed) return;

    setBusy(true);
    setActionError('');

    try {
      const updated = await bookingService.adminSetStatus(
        sel._id,
        status
      );

      setSel(updated);
      setRefreshKey(key => key + 1);
    } catch (error) {
      setActionError(
        error.response?.data?.message ||
        error.message ||
        'Failed to update booking'
      );
    } finally {
      setBusy(false);
    }
  }

  // Delete a cancelled booking
  async function deleteBooking() {
    if (!canManage || !sel || busy) return;

    if (sel.status !== 'cancelled') return;

    const confirmed = window.confirm(
      `Permanently delete booking ${sel.reference}?`
    );

    if (!confirmed) return;

    setBusy(true);
    setActionError('');

    try {
      await bookingService.adminRemove(sel._id);

      setSel(null);
      setRefreshKey(key => key + 1);
    } catch (error) {
      setActionError(
        error.response?.data?.message ||
        error.message ||
        'Failed to delete booking'
      );
    } finally {
      setBusy(false);
    }
  }

  function closeModal() {
    if (busy) return;

    setSel(null);
    setActionError('');
  }

  return (
    <>
      <div className="card">
        <DataState
          state={s}
          empty={
            <EmptyState
              icon={ClipboardList}
              title="No bookings yet"
              text="Bookings will appear here as attendees purchase tickets."
            />
          }
        >
          {(rows) => {
            const events = [
              ...new Map(
                rows.map(b => [
                  b.event?._id,
                  b.event?.title,
                ])
              ).entries(),
            ];

            const f = rows.filter(
              b =>
                (!ev || b.event?._id === ev) &&
                (!st || b.status === st) &&
                [
                  b.reference,
                  b.attendee?.fullName,
                  b.event?.title,
                ]
                  .join(' ')
                  .toLowerCase()
                  .includes(q.toLowerCase())
            );

            return (
              <>
                <div className="toolbar">
                  <input
                    className="input grow"
                    placeholder="Search reference, attendee or event..."
                    value={q}
                    onChange={e => setQ(e.target.value)}
                    aria-label="Search"
                  />

                  <select
                    className="input"
                    value={ev}
                    onChange={e => setEv(e.target.value)}
                    aria-label="Filter by event"
                  >
                    <option value="">All events</option>
                    {events.map(([id, title]) => (
                      <option key={id} value={id}>
                        {title}
                      </option>
                    ))}
                  </select>

                  <select
                    className="input"
                    value={st}
                    onChange={e => setSt(e.target.value)}
                    aria-label="Filter by status"
                  >
                    <option value="">All statuses</option>
                    <option>confirmed</option>
                    <option>pending</option>
                    <option>cancelled</option>
                  </select>
                </div>

                <DataTable
                  rows={f}
                  columns={[
                    {
                      label: 'Reference',
                      render: b => <b>{b.reference}</b>,
                    },
                    {
                      label: 'Attendee',
                      render: b => (
                        <>
                          {b.attendee?.fullName}
                          <div
                            className="muted"
                            style={{ fontSize: '.8rem' }}
                          >
                            {b.attendee?.email}
                          </div>
                        </>
                      ),
                    },
                    {
                      label: 'Event',
                      render: b => b.event?.title,
                    },
                    ...(admin
                      ? [
                          {
                            label: 'Organiser',
                            render: b => b.event?.business?.name,
                          },
                        ]
                      : []),
                    {
                      label: 'Ticket',
                      render: b =>
                        `${b.ticketType?.name} x ${b.quantity}`,
                    },
                    {
                      label: 'Amount',
                      render: b => fmtMoney(b.totalAmount),
                    },
                    {
                      label: 'Date',
                      render: b =>
                        fmtDate(b.createdAt.slice(0, 10)),
                    },
                    {
                      label: 'Status',
                      render: b => (
                        <StatusBadge status={b.status} />
                      ),
                    },
                    {
                      label: 'Actions',
                      render: b => (
                        <button
                          className="btn sm secondary"
                          onClick={() => {
                            setActionError('');
                            setSel(b);
                          }}
                        >
                          View Booking
                        </button>
                      ),
                    },
                  ]}
                />
              </>
            );
          }}
        </DataState>
      </div>

      {sel && (
        <Modal
          title={`Booking ${sel.reference}`}
          onClose={closeModal}
        >
          <table className="tbl">
            <tbody>
              {[
                [
                  'Attendee',
                  `${sel.attendee?.fullName} (${sel.attendee?.email})`,
                ],
                ['Event', sel.event?.title],
                ['Event date', fmtDate(sel.event?.date)],
                [
                  'Ticket',
                  `${sel.ticketType?.name} x ${sel.quantity}`,
                ],
                ['Amount', fmtMoney(sel.totalAmount)],
                ['Booked', fmtDateTime(sel.createdAt)],
              ].map(([k, v]) => (
                <tr key={k}>
                  <td className="muted">{k}</td>
                  <td><b>{v}</b></td>
                </tr>
              ))}

              <tr>
                <td className="muted">Status</td>
                <td>
                  <StatusBadge status={sel.status} />
                </td>
              </tr>
            </tbody>
          </table>

          {actionError && (
            <p role="alert" style={{ color: '#b91c1c' }}>
              {actionError}
            </p>
          )}

          {canManage && (
            <div
              style={{
                display: 'flex',
                gap: '.5rem',
                justifyContent: 'flex-end',
                flexWrap: 'wrap',
                marginTop: '1rem',
              }}
            >
              {sel.status === 'pending' && (
                <button
                  className="btn sm primary"
                  disabled={busy}
                  onClick={() => changeStatus('confirmed')}
                >
                  Confirm Booking
                </button>
              )}

              {['pending', 'confirmed'].includes(sel.status) && (
                <button
                  className="btn sm danger"
                  disabled={busy}
                  onClick={() => changeStatus('cancelled')}
                >
                  Cancel Booking
                </button>
              )}

              {sel.status === 'cancelled' && (
                <button
                  className="btn sm danger"
                  disabled={busy}
                  onClick={deleteBooking}
                >
                  Delete Booking
                </button>
              )}
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

export default function OrganiserBookings() {
  return (
    <>
      <PageHeader
        title="Bookings"
        subtitle="Bookings for your events."
      />
      <BookingsTable load={() => bookingService.organiserList()} />
    </>
  );
}