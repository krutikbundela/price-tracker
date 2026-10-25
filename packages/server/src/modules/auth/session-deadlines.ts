// The caller supplies a current database timestamp after its ordered locks.
// Access and family deadlines are independent; equality with any is expired.
export function sessionUnexpired(
  at: Date,
  deadlines: {
    issuedAt: Date;
    accessExpiresAt: Date;
    idleExpiresAt: Date;
    absoluteExpiresAt: Date;
  },
): boolean {
  const values = [
    at,
    deadlines.issuedAt,
    deadlines.accessExpiresAt,
    deadlines.idleExpiresAt,
    deadlines.absoluteExpiresAt,
  ];
  if (values.some((value) => !(value instanceof Date) || !Number.isFinite(value.getTime())))
    return false;
  const now = at.getTime();
  return (
    deadlines.issuedAt.getTime() <= now &&
    deadlines.accessExpiresAt.getTime() > now &&
    deadlines.idleExpiresAt.getTime() > now &&
    deadlines.absoluteExpiresAt.getTime() > now
  );
}
