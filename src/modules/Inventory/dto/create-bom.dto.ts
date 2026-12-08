import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';

export class BomItemDto {
  @IsNotEmpty({ message: 'La materia prima es requerida' })
  @IsNumber({}, { message: 'El ID de la materia prima debe ser un número' })
  rawMaterialId: number;

  @IsNotEmpty({ message: 'La cantidad requerida es obligatoria' })
  @IsNumber({}, { message: 'La cantidad debe ser un número' })
  @IsPositive({ message: 'La cantidad requerida debe ser mayor a 0' })
  quantityNeeded: number;

  @IsOptional()
  @IsNumber({}, { message: 'El porcentaje de merma debe ser un número' })
  wastePercentage?: number;
}

export class CreateBomDto {
  @IsNotEmpty({ message: 'El producto terminado es requerido' })
  @IsNumber({}, { message: 'El ID del producto debe ser un número' })
  finishedProductId: number;

  @IsNotEmpty({ message: 'El nombre de la receta es requerido' })
  @IsString({ message: 'El nombre debe ser un texto' })
  name: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsArray({ message: 'Los insumos deben ser un arreglo' })
  @ArrayMinSize(1, { message: 'Debe incluir al menos una materia prima' })
  @ValidateNested({ each: true })
  @Type(() => BomItemDto)
  items: BomItemDto[];
}
