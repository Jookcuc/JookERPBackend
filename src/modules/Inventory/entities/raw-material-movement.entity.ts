import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Company } from '../../company/entities/company.entity';
import { User } from '../../auth/entities/user.entity';
import { RawMaterial } from './raw-material.entity';

export enum RawMaterialMovementType {
  INGRESO = 'INGRESO',
  CONSUMO_PRODUCCION = 'CONSUMO_PRODUCCION',
  AJUSTE = 'AJUSTE',
}

@Entity('raw_material_movements')
export class RawMaterialMovement {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'company_id' })
  companyId: number;

  @Column({ name: 'raw_material_id' })
  rawMaterialId: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'movement_type', length: 50 })
  movementType: RawMaterialMovementType;

  @Column({ type: 'numeric', precision: 12, scale: 4 })
  quantity: number;

  @Column({ name: 'stock_after', type: 'numeric', precision: 12, scale: 4 })
  stockAfter: number;

  @Column({ name: 'related_document', length: 100, nullable: true })
  relatedDocument?: string;

  @Column({ type: 'text', nullable: true })
  justification?: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone' })
  createdAt: Date;

  @ManyToOne(() => Company, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'company_id' })
  company: Company;

  @ManyToOne(() => RawMaterial, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'raw_material_id' })
  rawMaterial: RawMaterial;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
