import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('company')
export class Company {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 50, nullable: true })
  rif: string;

  @Column({ name: 'fiscal_address', type: 'text', nullable: true })
  fiscalAddress: string;

  @Column({ length: 50, nullable: true })
  phone: string;

  @Column({ length: 255, nullable: true })
  email: string;

  @Column({ name: 'taxpayer_type', length: 50, nullable: true })
  taxpayerType: string;

  @Column({ name: 'commercial_registry', length: 255, nullable: true })
  commercialRegistry: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}