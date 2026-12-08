import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guard/jwt-auth.guard';
import { ProductionService } from './production.service';
import { CreateProductionOrderDto } from './dto/create-production-order.dto';
import { CreateBomDto } from './dto/create-bom.dto';
import { CreateRawMaterialDto } from './dto/create-raw-material.dto';
import { UpdateRawMaterialDto } from './dto/update-raw-material.dto';
import { AdjustRawMaterialStockDto } from './dto/adjust-raw-material-stock.dto';

@ApiTags('Inventory - Production')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('inventory/production')
export class ProductionController {
  constructor(private readonly productionService: ProductionService) {}

  /* ── Métricas y Órdenes ── */
  @Get('metrics')
  @ApiOperation({ summary: 'Obtener métricas consolidadas de producción' })
  getMetrics(@Request() req: any) {
    return this.productionService.getMetrics(req.user);
  }

  @Get('orders')
  @ApiOperation({ summary: 'Listar órdenes de producción realizadas' })
  getOrders(
    @Request() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.productionService.getOrders(
      req.user,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Post('orders')
  @ApiOperation({ summary: 'Ejecutar una orden de producción y actualizar inventario' })
  executeOrder(
    @Body() dto: CreateProductionOrderDto,
    @Request() req: any,
  ) {
    return this.productionService.executeProductionOrder(dto, req.user);
  }

  /* ── Insumos / Materias Primas ── */
  @Get('raw-materials')
  @ApiOperation({ summary: 'Listar todos los insumos y materias primas' })
  getRawMaterials(@Request() req: any) {
    return this.productionService.getRawMaterials(req.user);
  }

  @Get('raw-materials/:id')
  @ApiOperation({ summary: 'Obtener detalle de un insumo' })
  getRawMaterialById(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: any,
  ) {
    return this.productionService.getRawMaterialById(id, req.user);
  }

  @Post('raw-materials')
  @ApiOperation({ summary: 'Registrar un nuevo insumo / materia prima' })
  createRawMaterial(
    @Body() dto: CreateRawMaterialDto,
    @Request() req: any,
  ) {
    return this.productionService.createRawMaterial(dto, req.user);
  }

  @Patch('raw-materials/:id')
  @ApiOperation({ summary: 'Actualizar datos de un insumo' })
  updateRawMaterial(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRawMaterialDto,
    @Request() req: any,
  ) {
    return this.productionService.updateRawMaterial(id, dto, req.user);
  }

  @Delete('raw-materials/:id')
  @ApiOperation({ summary: 'Eliminar un insumo' })
  deleteRawMaterial(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: any,
  ) {
    return this.productionService.deleteRawMaterial(id, req.user);
  }

  @Post('raw-materials/:id/adjust-stock')
  @ApiOperation({ summary: 'Ajustar o ingresar stock a un insumo' })
  adjustRawMaterialStock(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AdjustRawMaterialStockDto,
    @Request() req: any,
  ) {
    return this.productionService.adjustRawMaterialStock(id, dto, req.user);
  }

  /* ── Simulador y Fichas Técnicas (BOM) ── */
  @Get('simulator/:productId')
  @ApiOperation({
    summary:
      'Simular cuántas unidades se pueden fabricar con el stock actual y detectar cuello de botella',
  })
  getSimulator(
    @Param('productId', ParseIntPipe) productId: number,
    @Request() req: any,
  ) {
    return this.productionService.getSimulator(productId, req.user);
  }

  @Get('boms')
  @ApiOperation({ summary: 'Listar todas las fichas técnicas (recetas BOM)' })
  getBoms(@Request() req: any) {
    return this.productionService.getBoms(req.user);
  }

  @Get('boms/:id')
  @ApiOperation({ summary: 'Obtener detalle de una ficha técnica (BOM)' })
  getBomById(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: any,
  ) {
    return this.productionService.getBomById(id, req.user);
  }

  @Post('boms')
  @ApiOperation({ summary: 'Crear una nueva ficha técnica (BOM)' })
  createBom(@Body() dto: CreateBomDto, @Request() req: any) {
    return this.productionService.createBom(dto, req.user);
  }

  @Delete('boms/:id')
  @ApiOperation({ summary: 'Eliminar una ficha técnica (BOM)' })
  deleteBom(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: any,
  ) {
    return this.productionService.deleteBom(id, req.user);
  }
}
