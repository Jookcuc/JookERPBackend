import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Product } from './product.entity';
import { ProductionBom } from './production-bom.entity';

@Entity('production_order')
export class ProductionOrder {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_number', length: 50 })
  orderNumber: string;

  @Column({ name: 'company_id' })
  companyId: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'finished_product_id' })
  finishedProductId: number;

  @Column({ name: 'bom_id', nullable: true })
  bomId?: number | null;

  @Column({
    name: 'quantity_produced',
    type: 'numeric',
    precision: 12,
    scale: 2,
  })
  quantityProduced: number;

  @Column({
    name: 'unit_cost',
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
  })
  unitCost: number;

  @Column({
    name: 'total_cost',
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
  })
  totalCost: number;

  @Column({ length: 50, default: 'COMPLETED' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'finished_product_id' })
  finishedProduct: Product;

  @ManyToOne(() => ProductionBom, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'bom_id' })
  bom?: ProductionBom | null;
}
