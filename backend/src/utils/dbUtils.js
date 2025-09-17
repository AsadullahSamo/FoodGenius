export function getRowUserId(row) {
  if (!row) return null;
  // support both camelCase and snake_case column names returned by different DB layers
  return row.userId ?? row.user_id ?? row.userid ?? null;
}
