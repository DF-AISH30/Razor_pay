import { Injectable } from '@nestjs/common';

// Application service layer: keep behavior out of the HTTP controller.
@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }
}
