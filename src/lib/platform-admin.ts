/** Email del administrador de plataforma (Aitor). */
export const PLATFORM_ADMIN_EMAIL = "amerino.amenabar@gmail.com";

export function isPlatformAdminEmail(email: string | null | undefined) {
  if (!email) return false;
  return email.trim().toLowerCase() === PLATFORM_ADMIN_EMAIL.toLowerCase();
}
