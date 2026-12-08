import { IsEmail, IsNotEmpty, IsString, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    example: 'example@gmail.com',
    description: 'Email registrado del usuario',
  })
  @IsEmail({}, { message: 'Email inválido' })
  @IsNotEmpty({ message: 'El email es requerido' })
  email: string;

  @ApiProperty({
    example: 'Password123!',
    description: 'Contraseña del usuario',
  })
  @IsNotEmpty({ message: 'La contraseña es requerida' })
  @IsString()
  password: string;

  @ApiProperty({
    example: true,
    description: 'Mantener sesión iniciada en el equipo',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}