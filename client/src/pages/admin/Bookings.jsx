import { bookingService } from '../../services';
import { PageHeader } from '../../components/UI';
import { BookingsTable } from '../business/Bookings';

export default function AdminBookings() {
  return (
    <>
      <PageHeader
        title="Booking management"
        subtitle="Monitor and manage bookings across all events."
      />

      <BookingsTable
        admin
        load={() => bookingService.adminList()}
      />
    </>
  );
}