import type { Client } from 'pg';
import { z } from 'zod';
import { Id } from '@price-tracker/contracts';
const validate = (id: string, seconds: number) => {
  Id.parse(id);
  z.int().min(1).max(10000).parse(seconds);
};
// Synthetic run-owned clock controls. Keep code/destination/message/expiry fixed;
// these timestamp edits are never evidence of elapsed live provider behavior.
export async function ageMailRetry(owner: Client, id: string, seconds: number): Promise<void> {
  validate(id, seconds);
  await owner.query(
    "UPDATE app.account_message_deliveries SET not_before=not_before-$2::integer*interval '1 second',updated_at=updated_at-$2::integer*interval '1 second' WHERE id=$1",
    [id, seconds],
  );
}
export async function ageMailRecovery(owner: Client, id: string, seconds: number): Promise<void> {
  validate(id, seconds);
  await owner.query('BEGIN');
  try {
    await owner.query(
      "UPDATE app.account_message_deliveries SET lease_expires_at=lease_expires_at-$2::integer*interval '1 second',heartbeat_at=heartbeat_at-$2::integer*interval '1 second',not_before=not_before-$2::integer*interval '1 second',updated_at=updated_at-$2::integer*interval '1 second' WHERE id=$1",
      [id, seconds],
    );
    await owner.query(
      "UPDATE app.account_message_attempts SET authorized_at=authorized_at-$2::integer*interval '1 second',start_deadline=start_deadline-$2::integer*interval '1 second',send_deadline=send_deadline-$2::integer*interval '1 second',started_at=started_at-$2::integer*interval '1 second',finished_at=finished_at-$2::integer*interval '1 second',retry_not_before=retry_not_before-$2::integer*interval '1 second',created_at=created_at-$2::integer*interval '1 second' WHERE delivery_id=$1",
      [id, seconds],
    );
    await owner.query(
      "UPDATE app.resource_permits SET lease_expires_at=lease_expires_at-$2::integer*interval '1 second',operation_deadline=operation_deadline-$2::integer*interval '1 second',recovery_not_before=recovery_not_before-$2::integer*interval '1 second' WHERE operation_id=$1",
      [id, seconds],
    );
    await owner.query(
      "UPDATE app.quota_reservations SET reserved_at=reserved_at-$2::integer*interval '1 second',counts_until=counts_until-$2::integer*interval '1 second',transmission_deadline=transmission_deadline-$2::integer*interval '1 second',created_at=created_at-$2::integer*interval '1 second' WHERE operation_id=$1",
      [id, seconds],
    );
    await owner.query('COMMIT');
  } catch (error) {
    await owner.query('ROLLBACK');
    throw error;
  }
}
