import { IsString, IsOptional, MaxLength, IsEmail } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateCompanyDto {
  @ApiPropertyOptional({ example: 'Distribuidora López & Asociados C.A.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({ example: 'J-12345678-0' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  rif?: string;

  @ApiPropertyOptional({ example: 'Av. Libertador, Edif. Torre Polar, Piso 10, Caracas' })
  @IsOptional()
  @IsString()
  fiscalAddress?: string;

  @ApiPropertyOptional({ example: '+58 212 5551234' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  phone?: string;

  @ApiPropertyOptional({ example: 'fiscal@empresa.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'ORDINARIO' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  taxpayerType?: string;

  @ApiPropertyOptional({ example: 'Tomo 45-A, Número 123' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  commercialRegistry?: string;
}