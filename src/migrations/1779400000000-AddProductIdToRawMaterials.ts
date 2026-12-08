import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from 'typeorm';

export class AddProductIdToRawMaterials1779400000000 implements MigrationInterface {
  name = 'AddProductIdToRawMaterials1779400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('raw_materials');
    if (table && !table.columns.some((col) => col.name === 'product_id')) {
      await queryRunner.addColumn(
        'raw_materials',
        new TableColumn({
          name: 'product_id',
          type: 'integer',
          isNullable: true,
        }),
      );

      await queryRunner.createForeignKey(
        'raw_materials',
        new TableForeignKey({
          columnNames: ['product_id'],
          referencedTableName: 'product',
          referencedColumnNames: ['id'],
          onDelete: 'SET NULL',
          name: 'FK_raw_materials_product_id',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('raw_materials');
    if (table && table.columns.some((col) => col.name === 'product_id')) {
      const fk = table.foreignKeys.find(
        (k) => k.columnNames.indexOf('product_id') !== -1,
      );
      if (fk) {
        await queryRunner.dropForeignKey('raw_materials', fk);
      }
      await queryRunner.dropColumn('raw_materials', 'product_id');
    }
  }
}
