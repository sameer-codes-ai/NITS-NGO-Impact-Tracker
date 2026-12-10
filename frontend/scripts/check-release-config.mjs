import nextEnv from '@next/env';
import { isIP } from 'node:net';

nextEnv.loadEnvConfig(process.cwd());

function checkEndpoint(name, pathname) {
  const endpoint = URL.parse(process.env[name] ?? '');
  const hostname = endpoint?.hostname.replace(/^\[|\]$/g, '');
  const loopback = hostname === 'localhost' || hostname?.endsWith('.localhost') || hostname === '::1' ||
    (hostname && isIP(hostname) === 4 && hostname.startsWith('127.'));
  if (!endpoint || endpoint.protocol !== 'https:' || loopback ||
    endpoint.pathname.replace(/\/$/, '') !== pathname || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
    throw new Error(`Set ${name} to the deployed HTTPS hostname${pathname ? ` with the ${pathname} path` : ''}.`);
  }
}

try {
  checkEndpoint('NEXT_PUBLIC_API_URL', '/api');
  checkEndpoint('NEXT_PUBLIC_SOCKET_URL', '');
  console.log('Frontend release endpoints are configured.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
