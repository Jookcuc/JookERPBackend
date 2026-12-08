import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ProductionBom } from './production-bom.entity';
import { RawMaterial } from './raw-material.entity';

@Entity('bom_item')
export class BomItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'bom_id' })
  bomId: number;

  @Column({ name: 'raw_material_id' })
  rawMaterialId: number;

  @Column({
    name: 'quantity_needed',
    type: 'numeric',
    precision: 12,
    scale: 4,
  })
  quantityNeeded: number;

  @Column({
    name: 'waste_percentage',
    type: 'numeric',
    precision: 5,
    scale: 2,
    default: 0,
  })
  wastePercentage: number;

  @ManyToOne(() => ProductionBom, (bom) => bom.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'bom_id' })
  bom: ProductionBom;

  @ManyToOne(() => RawMaterial, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'raw_material_id' })
  rawMaterial: RawMaterial;
}
