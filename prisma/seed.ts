import { PrismaClient } from '@prisma/client';
import { INITIAL_MANUFACTURERS, INITIAL_MODELS, INITIAL_VARIANTS, INITIAL_SPECIFICATIONS } from '../src/data/vehicleData';
import { INITIAL_COMMODITY_FEEDS, INITIAL_MATERIAL_ARCHETYPES, INITIAL_VALUATION_HISTORY, INITIAL_SYSTEM_ALERTS } from '../src/data/riverData';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting optimized bulk database seeding...');

  // 1. Manufacturers
  console.log('Bulk seeding Manufacturers...');
  await prisma.vehicleManufacturer.createMany({
    data: INITIAL_MANUFACTURERS.map((mfg) => ({
      manufacturer_id: mfg.Manufacturer_ID,
      manufacturer_name: mfg.Manufacturer_Name,
      website: mfg.Website,
      country: mfg.Country,
      category: mfg.Category,
    })),
    skipDuplicates: true,
  });

  // 2. Models
  console.log('Bulk seeding Models...');
  await prisma.vehicleModel.createMany({
    data: INITIAL_MODELS.map((m) => ({
      model_id: m.Model_ID,
      manufacturer_id: m.Manufacturer_ID,
      model_name: m.Model_Name,
      category: m.Category,
      body_type: m.Body_Type,
      launch_date: m.Launch_Date,
      discontinued_date: m.Discontinued_Date,
      official_model_url: m.Official_Model_URL,
    })),
    skipDuplicates: true,
  });

  // 3. Variants
  console.log('Bulk seeding Variants...');
  await prisma.vehicleVariant.createMany({
    data: INITIAL_VARIANTS.map((v) => ({
      variant_id: v.Variant_ID,
      model_id: v.Model_ID,
      variant_name: v.Variant_Name,
      fuel_type: v.Fuel,
      transmission: v.Transmission,
      drive_type: v.Drive || 'FWD',
      seating_capacity: v.Seats || 5,
      engine_cc: v.Engine || null,
      battery_capacity_kwh: v.Battery || null,
      status: v.Status || 'Current',
      source: v.Source || null,
    })),
    skipDuplicates: true,
  });

  // 4. Specifications
  console.log('Bulk seeding Specifications...');
  await prisma.vehicleSpecification.createMany({
    data: INITIAL_SPECIFICATIONS.map((spec) => ({
      variant_id: spec.Variant_ID,
      power_ps: spec.Power_PS !== undefined ? String(spec.Power_PS) : null,
      torque_nm: spec.Torque_Nm !== undefined ? String(spec.Torque_Nm) : null,
      ground_clearance_mm: spec.Ground_Clearance_mm !== undefined ? String(spec.Ground_Clearance_mm) : null,
      payload_capacity_kg: spec.Payload_Capacity_kg !== undefined ? String(spec.Payload_Capacity_kg) : null,
      typical_scrap_weight_kg: Number(spec.Typical_Scrap_Weight_kg) || 1000,
      major_assemblies: spec.Major_Assemblies || null,
      high_value_parts: spec.High_Value_Parts || null,
      known_salvage_demand: spec.Known_Salvage_Demand || 'Medium',
    })),
    skipDuplicates: true,
  });

  // 5. Commodity River
  console.log('Bulk seeding Commodity River...');
  await prisma.commodityRiver.createMany({
    data: INITIAL_COMMODITY_FEEDS.map((feed) => ({
      feed_id: feed.feed_id,
      category: feed.category,
      item_name: feed.item_name,
      unit: feed.unit,
      rate_inr: feed.rate_inr,
      market_source: feed.market_source,
      quality_grade: feed.quality_grade,
      verification_status: feed.verification_status,
    })),
    skipDuplicates: true,
  });

  // 6. Valuation Recipes
  console.log('Bulk seeding Valuation Recipes...');
  await prisma.valuationRecipe.createMany({
    data: INITIAL_MATERIAL_ARCHETYPES.map((recipe) => ({
      recipe_id: recipe.archetype_id,
      archetype_name: recipe.archetype_name,
      steel_fraction: recipe.steel_pct / 100,
      aluminum_fraction: recipe.aluminum_pct / 100,
      copper_fraction: recipe.copper_pct / 100,
      pgm_base_value_inr: 15500.0,
      is_active: true,
      last_updated_by: recipe.last_updated_by || 'Super-Admin',
    })),
    skipDuplicates: true,
  });

  // 7. Valuation History
  console.log('Bulk seeding Valuation History...');
  const variantMap: Record<string, string> = {
    'VAR_SWIFT_ZXI_PLUS': 'VAR003',
    'VAR_CURVV_EV_EMPOWERED': 'VAR012',
    'VAR_THAR_ROXX_AX7L': 'VAR020',
    'VAR_PRIMA_5530S': 'VAR103',
  };

  await prisma.valuationHistory.createMany({
    data: INITIAL_VALUATION_HISTORY.map((hist) => ({
      history_id: hist.history_id,
      variant_id: variantMap[hist.variant_id] || 'VAR001',
      kerb_weight_kg: hist.kerb_weight_kg,
      ferrous_value_inr: hist.ferrous_value_inr,
      non_ferrous_value_inr: hist.non_ferrous_value_inr,
      pgm_assemblies_value_inr: hist.pgm_assemblies_value_inr,
      total_recovery_value_trv_inr: hist.total_recovery_value_trv_inr,
      verification_flag: hist.verification_flag,
    })),
    skipDuplicates: true,
  });

  // 8. System Alerts
  console.log('Bulk seeding System Alerts...');
  await prisma.systemAlert.createMany({
    data: INITIAL_SYSTEM_ALERTS.map((alert) => ({
      alert_type: alert.module,
      severity: alert.severity,
      source: alert.source,
      message: alert.message,
      status: 'OPEN',
    })),
  });

  console.log('✅ Bulk seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
