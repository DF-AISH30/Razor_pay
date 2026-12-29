import { ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { RazorpayWebhookGuard } from './razorpay-webhook.guard.js';

describe('RazorpayWebhookGuard', () => {
  const secret = 'webhook-test-secret';
  const rawBody = Buffer.from('{"event":"payment.captured"}');

  function createContext(signature: string): ExecutionContext {
    const request = {
      headers: {
        'x-razorpay-signature': signature,
        'x-razorpay-event-id': 'evt_test_123',
      },
      rawBody,
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  }

  function createGuard() {
    const configService = {
      getOrThrow: () => secret,
    } as ConfigService;
    return new RazorpayWebhookGuard(configService);
  }

  it('accepts a signature calculated from the exact raw request body', () => {
    const signature = createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    expect(createGuard().canActivate(createContext(signature))).toBe(true);
  });

  it('rejects invalid signatures', () => {
    expect(() =>
      createGuard().canActivate(createContext('0'.repeat(64))),
    ).toThrow('Invalid webhook signature');
  });
});
