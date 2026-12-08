import { IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export class CreateProductionOrderDto {
  @IsNotEmpty({ message: 'El producto a fabricar es requerido' })
  @IsNumber({}, { message: 'El ID del producto debe ser un número' })
  finishedProductId: number;

  @IsNotEmpty({ message: 'La cantidad a fabricar es requerida' })
  @IsNumber({}, { message: 'La cantidad debe ser un número' })
  @IsPositive({ message: 'La cantidad a fabricar debe ser mayor a 0' })
  quantityToProduce: number;

  @IsOptional()
  @IsNumber({}, { message: 'El ID de la receta debe ser un número' })
  bomId?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
