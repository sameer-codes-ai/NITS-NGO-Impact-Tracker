export function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret?.trim()) throw new Error('JWT_SECRET must be configured');
  if (process.env.NODE_ENV === 'production' &&
    (Buffer.byteLength(secret) < 32 || secret === 'your-super-secret-jwt-key-change-in-production')) {
    throw new Error('Configure a random JWT_SECRET of at least 32 bytes in production');
  }
  return secret;
}

export function allowedOrigins() {
  const configured = process.env.CORS_ORIGINS || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000');
  const origins = configured.split(',').map((value) => value.trim()).filter(Boolean);
  if (!origins.length || origins.some((origin) => {
    const url = URL.parse(origin);
    return !url || url.origin !== origin || !['http:', 'https:'].includes(url.protocol) ||
      (process.env.NODE_ENV === 'production' && url.protocol !== 'https:');
  })) {
    throw new Error('CORS_ORIGINS must list exact frontend origins, using HTTPS in production');
  }
  return origins;
}

export function trustProxyHops() {
  const hops = process.env.TRUST_PROXY_HOPS ?? '0';
  if (!/^[0-5]$/.test(hops)) throw new Error('TRUST_PROXY_HOPS must be between 0 and 5');
  return Number(hops);
}
