/** Directorate admins are configured via the ADMIN_MATRICS env var. */
export function getAdminMatrics(): string[] {
  return (process.env.ADMIN_MATRICS ?? "")
    .split(",")
    .map((m) => m.trim().toUpperCase())
    .filter(Boolean);
}

export function isAdminMatric(matric: string): boolean {
  return getAdminMatrics().includes(matric.trim().toUpperCase());
}
