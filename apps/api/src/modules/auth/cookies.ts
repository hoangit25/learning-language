/**
 * Minimal cookie header reader. The refresh token is the only cookie the API reads, so a
 * dependency is not justified; parsing follows RFC 6265 closely enough for `name=value;
 * name2=value2` and tolerates malformed pairs.
 */
export function readCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) {
    return null;
  }

  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');

    if (separator === -1) {
      continue;
    }

    if (part.slice(0, separator).trim() !== name) {
      continue;
    }

    const value = part.slice(separator + 1).trim();

    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  return null;
}
