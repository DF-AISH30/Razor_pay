import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { VerifyPaymentDto } from './dto/verify-payment.dto.js';
import { RazorpayWebhookGuard } from './guards/razorpay-webhook.guard.js';
import { PaymentsService } from './payments.service.js';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('items')
  getItems() {
    return this.paymentsService.getCatalogItems();
  }

  @Post('orders')
  createOrder(@Body() createOrderDto: CreateOrderDto) {
    return this.paymentsService.createOrder(createOrderDto);
  }

  @Get('orders/:orderId')
  getOrderStatus(@Param('orderId') orderId: string) {
    return this.paymentsService.getOrderStatus(orderId);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  verifyPayment(@Body() verifyPaymentDto: VerifyPaymentDto) {
    return this.paymentsService.verifyPayment(verifyPaymentDto);
  }

  @Post('webhooks/razorpay')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RazorpayWebhookGuard)
  handleRazorpayWebhook(
    @Req() request: RawBodyRequest<Request>,
    @Body() payload: Record<string, unknown>,
  ) {
    const eventId = request.headers['x-razorpay-event-id'];
    if (typeof eventId !== 'string') {
      throw new BadRequestException('Missing x-razorpay-event-id header');
    }
    return this.paymentsService.processWebhook(eventId, payload);
  }
}
