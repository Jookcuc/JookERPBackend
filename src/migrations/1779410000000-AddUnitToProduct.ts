import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddUnitToProduct1779410000000 implements MigrationInterface {
  name = 'AddUnitToProduct1779410000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('product');
    if (table && !table.columns.some((col) => col.name === 'unit')) {
      await queryRunner.addColumn(
        'product',
        new TableColumn({
          name: 'unit',
          type: 'varchar',
          length: '50',
          default: "'Uds'",
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('product');
    if (table && table.columns.some((col) => col.name === 'unit')) {
      await queryRunner.dropColumn('product', 'unit');
    }
  }
}
