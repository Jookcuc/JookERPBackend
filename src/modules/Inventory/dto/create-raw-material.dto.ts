import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateRawMaterialDto {
  @ApiProperty({ example: 'Hierro Gris', description: 'Nombre del insumo o materia prima' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'INS-001', description: 'Código único del insumo' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 'Kg', description: 'Unidad de medida (Kg, Ton, Lt, M, Uds)' })
  @IsString()
  @IsNotEmpty()
  unit: string;

  @ApiProperty({ example: 1.5, description: 'Costo unitario en USD por unidad de medida' })
  @IsNumber()
  @Min(0)
  cost: number;

  @ApiProperty({ example: 5000, description: 'Cantidad actual en existencia / stock' })
  @IsNumber()
  @Min(0)
  stock: number;

  @ApiProperty({ example: 200, description: 'Stock mínimo para alertas', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minStock?: number;

  @ApiProperty({ example: 'Hierro fundido de primera para fabricación de bombas', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'MATERIA_PRIMA', description: 'Rubro / categoría (MATERIA_PRIMA, ENSAMBLE, ACABADO, MANO_DE_OBRA, VARIOS)', required: false })
  @IsOptional()
  @IsString()
  category?: string;
}
