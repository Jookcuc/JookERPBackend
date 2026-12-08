import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { ProductionController } from './production.controller';
import { ProductionService } from './production.service';
import { Discount } from './entities/discount.entity';
import { ProductType } from './entities/product-type.entity';
import { Product } from './entities/product.entity';
import { InventoryMovement } from './entities/inventory-movement.entity';
import { ProductionBom } from './entities/production-bom.entity';
import { BomItem } from './entities/bom-item.entity';
import { ProductionOrder } from './entities/production-order.entity';
import { RawMaterial } from './entities/raw-material.entity';
import { RawMaterialMovement } from './entities/raw-material-movement.entity';
import { S3Module } from '../s3/s3.module';
import { TransactionsModule } from '../transactions/transactions.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductType,
      Product,
      InventoryMovement,
      Discount,
      ProductionBom,
      BomItem,
      ProductionOrder,
      RawMaterial,
      RawMaterialMovement,
    ]),
    S3Module,
    TransactionsModule,
  ],
  controllers: [InventoryController, ProductionController],
  providers: [InventoryService, ProductionService],
  exports: [InventoryService, ProductionService],
})
export class InventoryModule {}
