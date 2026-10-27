/** Pure deadline policy; callers supply trusted DB time under authority locks. */
export function replayWindowState(
  row: { committed_at: Date; replay_expires_at: Date },
  at: Date,
): 'live' | 'expired' | 'invalid' {
  const committed = row.committed_at.getTime(),
    expiry = row.replay_expires_at.getTime(),
    now = at.getTime();
  if (
    ![committed, expiry, now].every(Number.isFinite) ||
    expiry - committed !== 60000 ||
    now < committed
  )
    return 'invalid';
  return now < expiry ? 'live' : 'expired';
}
