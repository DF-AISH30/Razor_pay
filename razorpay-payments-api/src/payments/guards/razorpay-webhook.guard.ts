import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { verifyHmacSha256Signature } from '../utils/signature-verifier.js';

@Injectable()
export class RazorpayWebhookGuard implements CanActivate {
  private readonly logger = new Logger(RazorpayWebhookGuard.name);

  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<RawBodyRequest<Request>>();

    const signature = request.headers['x-razorpay-signature'];
    const eventId = request.headers['x-razorpay-event-id'];

    if (!signature || typeof signature !== 'string') {
      throw new UnauthorizedException('Missing x-razorpay-signature header');
    }

    if (
      !eventId ||
      typeof eventId !== 'string' ||
      eventId.trim().length === 0
    ) {
      throw new BadRequestException('Missing x-razorpay-event-id header');
    }

    if (!request.rawBody) {
      this.logger.error(
        'req.rawBody is undefined. Ensure rawBody: true is set in NestFactory.create().',
      );
      throw new BadRequestException('Raw request body unavailable');
    }

    const webhookSecret = this.configService.getOrThrow<string>(
      'RAZORPAY_WEBHOOK_SECRET',
    );

    const isValid = verifyHmacSha256Signature(
      webhookSecret,
      request.rawBody,
      signature,
    );

    if (!isValid) {
      this.logger.warn(`Invalid webhook signature for event ${eventId}`);
      throw new UnauthorizedException('Invalid webhook signature');
    }

    return true;
  }
}
