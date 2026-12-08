import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class AdjustRawMaterialStockDto {
  @ApiProperty({ example: 1000, description: 'Cantidad a sumar (positivo) o restar (negativo)' })
  @IsNumber()
  @IsNotEmpty()
  quantity: number;

  @ApiPropertyOptional({ example: 0.55, description: 'Costo o precio unitario de la compra (actualiza último valor)' })
  @IsOptional()
  @IsNumber()
  unitCost?: number;

  @ApiPropertyOptional({ example: true, description: 'Registrar egreso en movimientos financieros' })
  @IsOptional()
  @IsBoolean()
  registerTransaction?: boolean;

  @ApiPropertyOptional({ example: 1, description: 'ID del banco de donde sale el egreso' })
  @IsOptional()
  @IsNumber()
  bankId?: number;

  @ApiPropertyOptional({ example: 'Transferencia', description: 'Método de pago' })
  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @ApiPropertyOptional({ example: 'Compra de 1 tonelada de hierro', required: false })
  @IsOptional()
  @IsString()
  justification?: string;
}
