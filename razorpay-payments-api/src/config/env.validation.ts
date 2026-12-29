export function validateEnv(config: Record<string, unknown>) {
  const requiredKeys = [
    'MONGODB_URI',
    'RAZORPAY_KEY_ID',
    'RAZORPAY_KEY_SECRET',
    'RAZORPAY_WEBHOOK_SECRET',
  ];

  const missingKeys = requiredKeys.filter(
    (key) => typeof config[key] !== 'string' || config[key].trim().length === 0,
  );

  if (missingKeys.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingKeys.join(', ')}`,
    );
  }

  const port = config.PORT;
  if (
    port !== undefined &&
    (typeof port !== 'string' ||
      !/^\d+$/.test(port) ||
      Number(port) < 1 ||
      Number(port) > 65535)
  ) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  return config;
}
