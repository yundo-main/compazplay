export const VIEW_MODE_COOKIE_NAME = "compaz_view_mode";
export const VIEW_MODE_USER_VALUE = "user";

const VIEW_MODE_MAX_AGE_SECONDS = 86400;

export function isUserTestModeCookie(value?: string | null): boolean {
  return value === VIEW_MODE_USER_VALUE;
}

function isCompazplayDomain(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return lower === "compazplay.com" || lower.endsWith(".compazplay.com");
}

export function enableUserTestMode(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (isCompazplayDomain(window.location.hostname)) {
    document.cookie = `${VIEW_MODE_COOKIE_NAME}=${VIEW_MODE_USER_VALUE}; Domain=.compazplay.com; Path=/; Max-Age=${VIEW_MODE_MAX_AGE_SECONDS}; SameSite=Lax; Secure`;
  } else {
    document.cookie = `${VIEW_MODE_COOKIE_NAME}=${VIEW_MODE_USER_VALUE}; Path=/; Max-Age=${VIEW_MODE_MAX_AGE_SECONDS}; SameSite=Lax`;
  }
}

export function disableUserTestMode(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  document.cookie = `${VIEW_MODE_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
  if (isCompazplayDomain(window.location.hostname)) {
    document.cookie = `${VIEW_MODE_COOKIE_NAME}=; Domain=.compazplay.com; Path=/; Max-Age=0; SameSite=Lax; Secure`;
  }
}
