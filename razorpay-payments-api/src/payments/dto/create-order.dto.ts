import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateOrderDto {
  @ValidateIf((dto: CreateOrderDto) => dto.amountInr === undefined || dto.itemIds !== undefined)
  @IsArray()
  @ArrayMinSize(1, { message: 'Select at least one item to order' })
  @ArrayMaxSize(50, { message: 'A single order supports up to 50 items' })
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  itemIds?: string[];

  @ValidateIf((dto: CreateOrderDto) => dto.itemIds === undefined)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1, { message: 'Amount must be at least ₹1 (100 paise)' })
  amountInr?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  currency?: string = 'INR';

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
