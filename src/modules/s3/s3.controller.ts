import { Controller, Get, Put, Query, Req, Res } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { S3Service } from './s3.service';
import { PresignedUrlDto } from './dto/presigned-url.dto';
import { Public } from '../../common/decorators/public.decorator';
import type { Request, Response } from 'express';

@ApiTags('S3')
@ApiBearerAuth('JWT-auth')
@Controller('s3')
export class S3Controller {
  constructor(private readonly s3Service: S3Service) {}

  @Get('presigned-url')
  @ApiOperation({ summary: 'Generar presigned URL para subir archivos a S3 o almacenamiento local' })
  @ApiResponse({
    status: 200,
    description: 'Retorna uploadUrl (temporal 5 min) e imageUrl (permanente)',
    schema: {
      example: {
        uploadUrl:
          'https://jook-erp-bucket.s3.us-east-2.amazonaws.com/images/factura.pdf?X-Amz-Signature=...',
        imageUrl:
          'https://jook-erp-bucket.s3.us-east-2.amazonaws.com/images/1234567890-factura.pdf',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos' })
  @ApiResponse({ status: 500, description: 'Error al generar la URL' })
  getPresignedUrl(@Query() query: PresignedUrlDto, @Req() req: Request) {
    const forwardedProto = req.headers['x-forwarded-proto'];
    const protocol =
      (Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto)
        ?.split(',')[0]
        ?.trim() || req.protocol;
    const host = req.get('host') || 'localhost:3001';
    const baseUrl = `${protocol}://${host}`;
    return this.s3Service.generatePresignedUrl(
      query.filename,
      query.contentType,
      query.directory,
      baseUrl,
    );
  }

  @Public()
  @Put('direct-upload')
  @ApiOperation({ summary: 'Subida directa de archivos binarios (fallback local)' })
  async directUpload(
    @Query('key') key: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.s3Service.saveLocalFile(key, req, res);
  }

  @Public()
  @Get('file/*key')
  @ApiOperation({ summary: 'Servir archivo local' })
  async serveFile(@Req() req: Request, @Res() res: Response) {
    const prefix = '/api/v1/s3/file/';
    const rawKey = req.url.includes(prefix)
      ? decodeURIComponent(req.url.split(prefix)[1].split('?')[0])
      : Array.isArray((req.params as any)?.key)
        ? (req.params as any).key.join('/')
        : (req.params as any)?.key;
    return this.s3Service.serveLocalFile(rawKey, res);
  }
}
