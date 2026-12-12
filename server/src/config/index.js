function int(value, fallback) {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
}

function list(value) {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

/** Build runtime config from environment variables. */
export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const trustProxyRaw = env.TRUST_PROXY ?? '0';
  return {
    nodeEnv,
    isProduction: nodeEnv === 'production',
    isTest: nodeEnv === 'test',
    port: int(env.PORT, 3900),
    mongoUri: env.MONGODB_URI || '',
    clientOrigins: list(env.CLIENT_ORIGIN || 'http://localhost:5173'),
    publicBaseUrl: (env.PUBLIC_BASE_URL || 'http://localhost:5173').replace(/\/+$/, ''),
    trustProxy: /^\d+$/.test(trustProxyRaw) ? Number(trustProxyRaw) : trustProxyRaw,
    rateLimits: {
      createPerHour: int(env.RATE_LIMIT_CREATE_PER_HOUR, 20),
      attemptsPer10Min: int(env.RATE_LIMIT_ATTEMPTS_PER_10_MIN, 40),
      generalPer15Min: int(env.RATE_LIMIT_GENERAL_PER_15_MIN, 600),
    },
  };
}
