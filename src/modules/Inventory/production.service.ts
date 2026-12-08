import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { InventoryMovement, MovementType } from './entities/inventory-movement.entity';
import { ProductionBom } from './entities/production-bom.entity';
import { BomItem } from './entities/bom-item.entity';
import { ProductionOrder } from './entities/production-order.entity';
import { RawMaterial } from './entities/raw-material.entity';
import { RawMaterialMovement, RawMaterialMovementType } from './entities/raw-material-movement.entity';
import { ProductType } from './entities/product-type.entity';
import { TransactionsService } from '../transactions/transactions.service';
import { CreateProductionOrderDto } from './dto/create-production-order.dto';
import { CreateBomDto } from './dto/create-bom.dto';
import { CreateRawMaterialDto } from './dto/create-raw-material.dto';
import { UpdateRawMaterialDto } from './dto/update-raw-material.dto';
import { AdjustRawMaterialStockDto } from './dto/adjust-raw-material-stock.dto';

@Injectable()
export class ProductionService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(InventoryMovement)
    private readonly movementRepo: Repository<InventoryMovement>,
    @InjectRepository(ProductionBom)
    private readonly bomRepo: Repository<ProductionBom>,
    @InjectRepository(BomItem)
    private readonly bomItemRepo: Repository<BomItem>,
    @InjectRepository(ProductionOrder)
    private readonly orderRepo: Repository<ProductionOrder>,
    @InjectRepository(RawMaterial)
    private readonly rawMaterialRepo: Repository<RawMaterial>,
    @InjectRepository(RawMaterialMovement)
    private readonly rawMaterialMovementRepo: Repository<RawMaterialMovement>,
    @InjectRepository(ProductType)
    private readonly typeRepo: Repository<ProductType>,
    private readonly transactionsService: TransactionsService,
    private readonly dataSource: DataSource,
  ) {}

  /* ─────────────────────────────────────────────────────────────
   * Métricas y Órdenes
   * ───────────────────────────────────────────────────────────── */
  async getMetrics(user: any) {
    const orders = await this.orderRepo.find({
      where: { companyId: user.companyId },
    });

    const rawMaterials = await this.rawMaterialRepo.find({
      where: { companyId: user.companyId },
    });

    const totalOrders = orders.length;
    const totalProduced = orders.reduce(
      (sum, o) => sum + Number(o.quantityProduced || 0),
      0,
    );
    const totalCost = orders.reduce(
      (sum, o) => sum + Number(o.totalCost || 0),
      0,
    );

    const totalRawMaterials = rawMaterials.length;
    const totalMaterialsStockValue = rawMaterials.reduce(
      (sum, m) => sum + Number(m.cost || 0) * Number(m.stock || 0),
      0,
    );

    return {
      totalOrders,
      totalProduced,
      totalCost,
      totalRawMaterials,
      totalMaterialsStockValue: Number(totalMaterialsStockValue.toFixed(2)),
    };
  }

  async getOrders(user: any, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [data, total] = await this.orderRepo.findAndCount({
      where: { companyId: user.companyId },
      relations: ['finishedProduct', 'bom'],
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /* ─────────────────────────────────────────────────────────────
   * Insumos / Materias Primas (CRUD + Ajuste de Stock)
   * ───────────────────────────────────────────────────────────── */
  private async ensureMateriaPrimaProduct(material: RawMaterial, user: any): Promise<Product> {
    let type = await this.typeRepo.findOne({
      where: [
        { companyId: material.companyId, name: 'Materia Prima' },
        { companyId: material.companyId, code: 'MAT-PRIMA' },
      ],
    });

    if (!type) {
      type = this.typeRepo.create({
        companyId: material.companyId,
        userId: user?.id || user?.userId || 1,
        code: 'MAT-PRIMA',
        name: 'Materia Prima',
      });
      type = await this.typeRepo.save(type);
    }

    let product: Product | null = null;
    if (material.productId) {
      product = await this.productRepo.findOne({
        where: { id: material.productId, companyId: material.companyId },
      });
    }

    if (!product) {
      product = await this.productRepo.findOne({
        where: { code: material.code, companyId: material.companyId },
      });
    }

    const minStockInt = Math.round(Number(material.minStock)) || 1;

    if (product) {
      product.name = material.name;
      product.code = material.code;
      product.cost = Number(material.cost) || 0;
      product.stock = Number(material.stock) || 0;
      product.unit = material.unit || 'Kg';
      product.minStock = minStockInt;
      product.typeId = type.id;
      product.description = material.description || 'Materia prima / Insumo';
      await this.productRepo.save(product);
    } else {
      product = this.productRepo.create({
        companyId: material.companyId,
        userId: user?.id || user?.userId || 1,
        typeId: type.id,
        code: material.code,
        name: material.name,
        unit: material.unit || 'Kg',
        description: material.description || 'Materia prima / Insumo',
        cost: Number(material.cost) || 0,
        salePrice: Number(material.cost) || 0,
        stock: Number(material.stock) || 0,
        minStock: minStockInt,
        discount: 'No aplica',
      });
      product = await this.productRepo.save(product);
    }

    if (material.productId !== product.id) {
      material.productId = product.id;
      await this.rawMaterialRepo.update(material.id, { productId: product.id });
    }

    return product;
  }

  async getRawMaterials(user: any) {
    const materials = await this.rawMaterialRepo.find({
      where: { companyId: user.companyId },
      order: { name: 'ASC' },
    });

    // Auto-sanar sincronización si algún insumo no tiene productId vinculado
    for (const mat of materials) {
      if (!mat.productId) {
        await this.ensureMateriaPrimaProduct(mat, user).catch(() => null);
      }
    }

    return materials;
  }

  async getRawMaterialById(id: number, user: any) {
    const material = await this.rawMaterialRepo.findOne({
      where: { id, companyId: user.companyId },
    });
    if (!material) {
      throw new NotFoundException('Insumo no encontrado');
    }
    return material;
  }

  async createRawMaterial(dto: CreateRawMaterialDto, user: any) {
    const existing = await this.rawMaterialRepo.findOne({
      where: { code: dto.code, companyId: user.companyId },
    });
    if (existing) {
      throw new BadRequestException(`Ya existe un insumo con el código "${dto.code}"`);
    }

    const material = this.rawMaterialRepo.create({
      ...dto,
      companyId: user.companyId,
      userId: user.id,
    });

    const saved = await this.rawMaterialRepo.save(material);

    // Sincronizar automáticamente en el catálogo de productos como MATERIA PRIMA
    const linkedProduct = await this.ensureMateriaPrimaProduct(saved, user);
    saved.productId = linkedProduct.id;

    if (Number(dto.stock) > 0) {
      const movement = this.rawMaterialMovementRepo.create({
        companyId: user.companyId,
        rawMaterialId: saved.id,
        userId: user?.id || user?.userId || 1,
        movementType: RawMaterialMovementType.INGRESO,
        quantity: Number(dto.stock),
        stockAfter: Number(dto.stock),
        relatedDocument: 'STOCK-INICIAL',
        justification: 'Registro inicial de insumo',
      });
      await this.rawMaterialMovementRepo.save(movement);

      await this.movementRepo.save(
        this.movementRepo.create({
          productId: linkedProduct.id,
          userId: user?.id || user?.userId || 1,
          companyId: user.companyId,
          movementType: MovementType.ENTRADA_COMPRA,
          quantity: Number(dto.stock),
          relatedDocument: 'STOCK-INICIAL',
          justification: 'Registro inicial de materia prima en inventario',
        }),
      );
    }

    return saved;
  }

  async updateRawMaterial(id: number, dto: UpdateRawMaterialDto, user: any) {
    const material = await this.getRawMaterialById(id, user);

    if (dto.code && dto.code !== material.code) {
      const existing = await this.rawMaterialRepo.findOne({
        where: { code: dto.code, companyId: user.companyId },
      });
      if (existing && existing.id !== id) {
        throw new BadRequestException(`Ya existe un insumo con el código "${dto.code}"`);
      }
    }

    Object.assign(material, dto);
    const updated = await this.rawMaterialRepo.save(material);

    // Sincronizar cambios en el producto vinculado
    await this.ensureMateriaPrimaProduct(updated, user);

    return updated;
  }

  async deleteRawMaterial(id: number, user: any) {
    const material = await this.getRawMaterialById(id, user);
    if (material.productId) {
      const prod = await this.productRepo.findOne({ where: { id: material.productId } });
      if (prod) {
        prod.stock = 0;
        await this.productRepo.save(prod);
      }
    }
    await this.rawMaterialRepo.remove(material);
    return { message: 'Insumo eliminado exitosamente' };
  }

  async adjustRawMaterialStock(id: number, dto: AdjustRawMaterialStockDto, user: any) {
    const material = await this.getRawMaterialById(id, user);
    const newStock = Number(material.stock) + Number(dto.quantity);
    if (newStock < 0) {
      throw new BadRequestException(
        `El ajuste dejaría el stock en negativo. Stock actual: ${material.stock} ${material.unit}`,
      );
    }

    material.stock = newStock;
    if (dto.unitCost !== undefined && Number(dto.unitCost) > 0) {
      material.cost = Number(dto.unitCost); // Guarda el último valor por kilo/unidad
    }

    const saved = await this.rawMaterialRepo.save(material);

    // Sincronizar el producto en inventario
    const product = await this.ensureMateriaPrimaProduct(saved, user);
    if (product) {
      product.stock = newStock;
      if (dto.unitCost !== undefined && Number(dto.unitCost) > 0) {
        product.cost = Number(dto.unitCost);
      }
      await this.productRepo.save(product);

      // Registrar movimiento de inventario en almacén general
      await this.movementRepo.save(
        this.movementRepo.create({
          productId: product.id,
          userId: user?.id || user?.userId || 1,
          companyId: user.companyId,
          movementType:
            dto.quantity >= 0
              ? MovementType.ENTRADA_COMPRA
              : MovementType.AJUSTE_MANUAL,
          quantity: Math.abs(dto.quantity),
          relatedDocument: 'COMPRA-PRODUCCION',
          justification:
            dto.justification ||
            (dto.quantity >= 0
              ? `Compra / Ingreso de materia prima: ${material.name}`
              : `Ajuste / Salida de materia prima: ${material.name}`),
        }),
      );
    }

    // Registrar movimiento de insumos en producción
    const movement = this.rawMaterialMovementRepo.create({
      companyId: user.companyId,
      rawMaterialId: saved.id,
      userId: user?.id || user?.userId || 1,
      movementType:
        dto.quantity >= 0
          ? RawMaterialMovementType.INGRESO
          : RawMaterialMovementType.AJUSTE,
      quantity: Math.abs(dto.quantity),
      stockAfter: newStock,
      relatedDocument: 'COMPRA-PRODUCCION',
      justification:
        dto.justification ||
        (dto.quantity >= 0
          ? `Compra / Ingreso de insumo: ${dto.quantity} ${material.unit}`
          : `Ajuste manual de insumo`),
    });
    await this.rawMaterialMovementRepo.save(movement);

    // Si es un ingreso positivo y se solicita registrar movimiento financiero
    if (dto.quantity > 0 && dto.registerTransaction !== false) {
      const effectiveUnitCost =
        dto.unitCost !== undefined && Number(dto.unitCost) > 0
          ? Number(dto.unitCost)
          : Number(material.cost) || 0;

      const totalAmount = dto.quantity * effectiveUnitCost;

      if (totalAmount > 0) {
        await this.transactionsService.createDirectExpense(
          {
            amount: totalAmount,
            category: 'Materia Prima',
            bankId: dto.bankId,
            method: dto.paymentMethod || 'Transferencia',
            reference: `COMPRA-MP-${material.code}-${Date.now().toString().slice(-4)}`,
            description: `Compra de materia prima: ${material.name} (x${dto.quantity} ${material.unit} a $${effectiveUnitCost.toFixed(2)}/${material.unit})`,
            date: new Date(),
          },
          user,
        );
      }
    }

    return saved;
  }

  /* ─────────────────────────────────────────────────────────────
   * Fichas Técnicas (BOM - Recetas)
   * ───────────────────────────────────────────────────────────── */
  async getBoms(user: any) {
    return this.bomRepo.find({
      where: { companyId: user.companyId },
      relations: ['finishedProduct', 'items', 'items.rawMaterial'],
      order: { createdAt: 'DESC' },
    });
  }

  async getBomById(id: number, user: any) {
    const bom = await this.bomRepo.findOne({
      where: { id, companyId: user.companyId },
      relations: ['finishedProduct', 'items', 'items.rawMaterial'],
    });

    if (!bom) {
      throw new NotFoundException('Ficha técnica no encontrada');
    }

    return bom;
  }

  async createBom(dto: CreateBomDto, user: any) {
    const finishedProduct = await this.productRepo.findOne({
      where: { id: dto.finishedProductId, companyId: user.companyId },
    });

    if (!finishedProduct) {
      throw new NotFoundException('Producto terminado no encontrado en la empresa');
    }

    for (const item of dto.items) {
      const material = await this.rawMaterialRepo.findOne({
        where: { id: item.rawMaterialId, companyId: user.companyId },
      });
      if (!material) {
        throw new NotFoundException(
          `Insumo / materia prima con ID ${item.rawMaterialId} no existe en la empresa`,
        );
      }
    }

    const bom = this.bomRepo.create({
      companyId: user.companyId,
      userId: user.id,
      finishedProductId: dto.finishedProductId,
      name: dto.name,
      code: dto.code || `BOM-${dto.finishedProductId}-${Date.now().toString().slice(-4)}`,
      description: dto.description,
      items: dto.items.map((i) =>
        this.bomItemRepo.create({
          rawMaterialId: i.rawMaterialId,
          quantityNeeded: i.quantityNeeded,
          wastePercentage: i.wastePercentage || 0,
        }),
      ),
    });

    return this.bomRepo.save(bom);
  }

  async deleteBom(id: number, user: any) {
    const bom = await this.getBomById(id, user);
    await this.bomRepo.remove(bom);
    return { message: 'Ficha técnica eliminada correctamente' };
  }

  /* ─────────────────────────────────────────────────────────────
   * Simulador de Capacidad de Producción
   * ───────────────────────────────────────────────────────────── */
  async getSimulator(productId: number, user: any) {
    const finishedProduct = await this.productRepo.findOne({
      where: { id: productId, companyId: user.companyId },
    });

    if (!finishedProduct) {
      throw new NotFoundException('Producto no encontrado');
    }

    const bom = await this.bomRepo.findOne({
      where: { finishedProductId: productId, companyId: user.companyId },
      relations: ['items', 'items.rawMaterial'],
      order: { createdAt: 'DESC' },
    });

    if (!bom || !bom.items || bom.items.length === 0) {
      return {
        hasBom: false,
        finishedProduct,
        message: 'Este producto aún no tiene una Ficha Técnica (receta) configurada con insumos.',
        maxProducible: 0,
        materials: [],
      };
    }

    let estimatedUnitCost = 0;
    const materialAnalysis = bom.items.map((item) => {
      const mat = item.rawMaterial;
      const stock = Number(mat?.stock || 0);
      const neededPerUnit =
        Number(item.quantityNeeded) * (1 + Number(item.wastePercentage || 0) / 100);
      const maxForThis = neededPerUnit > 0 ? Math.floor(stock / neededPerUnit) : 0;
      const unitCostShare = Number(mat?.cost || 0) * neededPerUnit;
      estimatedUnitCost += unitCostShare;

      return {
        materialId: mat?.id,
        materialName: mat?.name,
        materialCode: mat?.code,
        unit: mat?.unit || 'Kg',
        currentStock: stock,
        neededPerUnit,
        wastePercentage: Number(item.wastePercentage || 0),
        unitCost: Number(mat?.cost || 0),
        costSharePerUnit: unitCostShare,
        maxProducibleUnits: maxForThis,
      };
    });

    const maxProducible =
      materialAnalysis.length > 0
        ? Math.min(...materialAnalysis.map((m) => m.maxProducibleUnits))
        : 0;

    const bottleneck = materialAnalysis.find(
      (m) => m.maxProducibleUnits === maxProducible,
    );

    return {
      hasBom: true,
      bomId: bom.id,
      bomName: bom.name,
      finishedProduct,
      maxProducible,
      bottleneck: bottleneck
        ? {
            materialId: bottleneck.materialId,
            materialName: bottleneck.materialName,
            unit: bottleneck.unit,
            currentStock: bottleneck.currentStock,
            neededPerUnit: bottleneck.neededPerUnit,
          }
        : null,
      estimatedUnitCost: Number(estimatedUnitCost.toFixed(2)),
      materials: materialAnalysis,
    };
  }

  /* ─────────────────────────────────────────────────────────────
   * Ejecución de Órdenes de Producción
   * ───────────────────────────────────────────────────────────── */
  async executeProductionOrder(dto: CreateProductionOrderDto, user: any) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const finishedProduct = await queryRunner.manager.findOne(Product, {
        where: { id: dto.finishedProductId, companyId: user.companyId },
      });

      if (!finishedProduct) {
        throw new NotFoundException('Producto a fabricar no encontrado');
      }

      let bom: ProductionBom | null = null;
      if (dto.bomId) {
        bom = await queryRunner.manager.findOne(ProductionBom, {
          where: { id: dto.bomId, companyId: user.companyId },
          relations: ['items', 'items.rawMaterial'],
        });
      } else {
        bom = await queryRunner.manager.findOne(ProductionBom, {
          where: { finishedProductId: dto.finishedProductId, companyId: user.companyId },
          relations: ['items', 'items.rawMaterial'],
          order: { createdAt: 'DESC' },
        });
      }

      if (!bom || !bom.items || bom.items.length === 0) {
        throw new BadRequestException(
          `El producto "${finishedProduct.name}" no tiene una Ficha Técnica (receta) con insumos configurados.`,
        );
      }

      // 1. Validar disponibilidad de stock de todos los insumos
      const consumptionDetails: Array<{
        material: RawMaterial;
        consumedQty: number;
        materialCost: number;
      }> = [];

      let accumulatedTotalCost = 0;

      for (const item of bom.items) {
        const material = await queryRunner.manager.findOne(RawMaterial, {
          where: { id: item.rawMaterialId, companyId: user.companyId },
        });

        if (!material) {
          throw new NotFoundException(
            `Insumo con ID ${item.rawMaterialId} no existe`,
          );
        }

        const qtyPerUnit =
          Number(item.quantityNeeded) * (1 + Number(item.wastePercentage || 0) / 100);
        const totalNeeded = qtyPerUnit * dto.quantityToProduce;

        if (Number(material.stock) < totalNeeded) {
          throw new BadRequestException(
            `Stock insuficiente de "${material.name}". Disponible: ${material.stock} ${material.unit}, Requerido para producir ${dto.quantityToProduce} unidades: ${totalNeeded.toFixed(2)} ${material.unit}`,
          );
        }

        const materialCost = Number(material.cost || 0) * totalNeeded;
        accumulatedTotalCost += materialCost;

        consumptionDetails.push({
          material,
          consumedQty: totalNeeded,
          materialCost,
        });
      }

      // 2. Generar número de orden único correlativo
      const lastOrder = await queryRunner.manager.findOne(ProductionOrder, {
        where: { companyId: user.companyId },
        order: { id: 'DESC' },
      });

      const nextNum = lastOrder ? lastOrder.id + 1 : 1;
      const orderNumber = `OP-${String(nextNum).padStart(4, '0')}`;

      // 3. Descontar insumos y registrar movimientos de CONSUMO_PRODUCCION
      for (const item of consumptionDetails) {
        const newStock = Number(item.material.stock) - item.consumedQty;
        item.material.stock = newStock;
        await queryRunner.manager.save(item.material);

        // Actualizar stock del producto vinculado en el inventario general
        if (item.material.productId) {
          const linkedProd = await queryRunner.manager.findOne(Product, {
            where: { id: item.material.productId, companyId: user.companyId },
          });
          if (linkedProd) {
            linkedProd.stock = newStock;
            await queryRunner.manager.save(linkedProd);

            const invMovement = queryRunner.manager.create(InventoryMovement, {
              companyId: user.companyId,
              productId: linkedProd.id,
              userId: user?.id || user?.userId || 1,
              movementType: MovementType.CONSUMO_PRODUCCION,
              quantity: item.consumedQty,
              relatedDocument: orderNumber,
              justification: `Consumo de ${item.consumedQty.toFixed(2)} ${item.material.unit} para Orden ${orderNumber}`,
            });
            await queryRunner.manager.save(invMovement);
          }
        }

        const rmMovement = queryRunner.manager.create(RawMaterialMovement, {
          companyId: user.companyId,
          rawMaterialId: item.material.id,
          userId: user?.id || user?.userId || 1,
          movementType: RawMaterialMovementType.CONSUMO_PRODUCCION,
          quantity: item.consumedQty,
          stockAfter: newStock,
          relatedDocument: orderNumber,
          justification: `Consumo de ${item.consumedQty.toFixed(2)} ${item.material.unit} para fabricar ${dto.quantityToProduce} unidades de "${finishedProduct.name}" (Orden ${orderNumber})`,
        });
        await queryRunner.manager.save(rmMovement);
      }

      // 4. Calcular costo unitario resultante
      const unitCost =
        dto.quantityToProduce > 0
          ? Number((accumulatedTotalCost / dto.quantityToProduce).toFixed(2))
          : 0;

      // 5. Incrementar stock del producto terminado y actualizar su costo unitario
      finishedProduct.stock = Number(finishedProduct.stock) + dto.quantityToProduce;
      if (unitCost > 0) {
        finishedProduct.cost = unitCost;
      }
      await queryRunner.manager.save(finishedProduct);

      // 6. Registrar movimiento de ENTRADA_PRODUCCION para el producto terminado
      const entryMovement = queryRunner.manager.create(InventoryMovement, {
        companyId: user.companyId,
        userId: user?.id || user?.userId || 1,
        productId: finishedProduct.id,
        movementType: MovementType.ENTRADA_PRODUCCION,
        quantity: dto.quantityToProduce,
        relatedDocument: orderNumber,
        justification: `Entrada de ${dto.quantityToProduce} unidades terminadas por Orden de Producción ${orderNumber}`,
      });
      await queryRunner.manager.save(entryMovement);

      // 7. Guardar registro de la Orden de Producción
      const productionOrder = queryRunner.manager.create(ProductionOrder, {
        orderNumber,
        companyId: user.companyId,
        userId: user?.id || user?.userId || 1,
        finishedProductId: finishedProduct.id,
        bomId: bom.id,
        quantityProduced: dto.quantityToProduce,
        unitCost,
        totalCost: Number(accumulatedTotalCost.toFixed(2)),
        status: 'COMPLETED',
        notes: dto.notes || `Fabricación de ${dto.quantityToProduce} unidades según receta "${bom.name}"`,
      });

      const savedOrder = await queryRunner.manager.save(productionOrder);

      await queryRunner.commitTransaction();

      return {
        message: `Orden ${orderNumber} ejecutada exitosamente. Se produjeron ${dto.quantityToProduce} unidades de "${finishedProduct.name}".`,
        order: savedOrder,
        finishedProduct: {
          id: finishedProduct.id,
          name: finishedProduct.name,
          newStock: finishedProduct.stock,
          unitCost: finishedProduct.cost,
        },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
