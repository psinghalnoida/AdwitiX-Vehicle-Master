import prisma from '../src/lib/prisma';

async function clearAllRecords() {
  console.log('🗑️ Deleting all records from database...');
  try {
    // Disable foreign key checks for clean truncation/deletion
    await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 0;');

    await prisma.valuationHistory.deleteMany({});
    await prisma.vehicleSpecification.deleteMany({});
    await prisma.vehicleVariant.deleteMany({});
    await prisma.vehicleModel.deleteMany({});
    await prisma.vehicleManufacturer.deleteMany({});
    await prisma.commodityRiver.deleteMany({});
    await prisma.valuationRecipe.deleteMany({});
    await prisma.systemAlert.deleteMany({});

    await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 1;');

    await prisma.systemAlert.create({
      data: {
        alert_type: 'DATABASE_CLEARED',
        severity: 'INFO',
        source: 'User Manual Request',
        message: 'All records deleted from database on user request.',
        status: 'PROCESSED',
      },
    });

    console.log('✅ All records successfully deleted from MySQL database.');
  } catch (error) {
    console.error('❌ Error clearing database records:', error);
  } finally {
    await prisma.$disconnect();
  }
}

clearAllRecords();
