// MySQL-backed data access layer. Maps between the snake_case DB schema
// (schema_mysql.sql) and the app's PascalCase TypeScript types (types.ts).
// Every function here assumes isDbEnabled() has already been checked by the
// caller — server.ts and the extraction scripts fall back to the bundled
// in-memory seed data when no database is configured.

import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { getPool } from './db';
import {
  Manufacturer,
  VehicleModel,
  Variant,
  Specification,
  FlatVehicleRecord,
  CommodityRiverFeed,
  ValuationHistoryRecord,
} from './types';

function toManufacturer(row: RowDataPacket): Manufacturer {
  return {
    Manufacturer_ID: row.manufacturer_id,
    Manufacturer_Name: row.manufacturer_name,
    Website: row.website,
    Country: row.country,
    Category: row.category,
    OEM_Status: row.oem_status,
  };
}

export async function getManufacturers(): Promise<Manufacturer[]> {
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM vehicle_manufacturers ORDER BY manufacturer_name'
  );
  return rows.map(toManufacturer);
}

function toModel(row: RowDataPacket): VehicleModel {
  return {
    Model_ID: row.model_id,
    Manufacturer_ID: row.manufacturer_id,
    Model_Name: row.model_name,
    Category: row.category,
    Launch_Date: row.launch_date,
    Discontinued_Date: row.discontinued_date,
    Body_Type: row.body_type,
    Official_Model_URL: row.official_model_url,
  };
}

export async function getModels(): Promise<VehicleModel[]> {
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM vehicle_models ORDER BY model_name'
  );
  return rows.map(toModel);
}

function toVariant(row: RowDataPacket): Variant {
  return {
    Variant_ID: row.variant_id,
    Model_ID: row.model_id,
    Variant_Name: row.variant_name,
    Fuel: row.fuel_type,
    Transmission: row.transmission,
    Drive: row.drive_type,
    Seats: row.seating_capacity,
    Engine: row.engine_cc ?? 'N/A',
    Battery: row.battery_capacity_kwh ?? 'N/A',
    Status: row.status,
    Source: row.source ?? '',
  };
}

export async function getVariants(): Promise<Variant[]> {
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM vehicle_variants ORDER BY variant_name'
  );
  return rows.map(toVariant);
}

function toSpecification(row: RowDataPacket): Specification {
  return {
    Variant_ID: row.variant_id,
    Power_PS: row.power_ps ?? 'N/A',
    Torque_Nm: row.torque_nm ?? 'N/A',
    Fuel_Tank_L: row.fuel_tank_l ?? 'N/A',
    Kerb_Weight_kg: row.kerb_weight_kg ?? row.typical_scrap_weight_kg ?? 'N/A',
    Ground_Clearance_mm: row.ground_clearance_mm ?? 'N/A',
    Tyres: row.tyres ?? 'N/A',
    Payload_Capacity_kg: row.payload_capacity_kg ?? 'N/A',
    Engine_Type: row.engine_type ?? undefined,
    Gearbox: row.gearbox ?? undefined,
    Airbags_Count: row.airbags_count ?? undefined,
    Battery_Position: row.battery_position ?? undefined,
    Motor_Position: row.motor_position ?? undefined,
    Typical_Scrap_Weight_kg: row.typical_scrap_weight_kg,
    Major_Assemblies: row.major_assemblies ?? undefined,
    High_Value_Parts: row.high_value_parts ?? undefined,
    Known_Salvage_Demand: row.known_salvage_demand ?? undefined,
  };
}

export async function getSpecifications(): Promise<Specification[]> {
  const [rows] = await getPool().query<RowDataPacket[]>('SELECT * FROM vehicle_specifications');
  return rows.map(toSpecification);
}

// Flat, denormalized master records for the table viewer / CSV export —
// equivalent to getFlatVehicleRecords() in src/data/vehicleData.ts, but
// sourced from the live database via a single join instead of in-memory maps.
export async function getFlatMasterRecords(): Promise<FlatVehicleRecord[]> {
  const [rows] = await getPool().query<RowDataPacket[]>(`
    SELECT
      m.manufacturer_id, m.manufacturer_name, m.oem_status,
      mod.model_id, mod.model_name, mod.category, mod.body_type, mod.official_model_url,
      v.variant_id, v.variant_name, v.fuel_type, v.engine_cc, v.battery_capacity_kwh,
      v.transmission, v.drive_type, v.seating_capacity, v.status, v.source,
      s.power_ps, s.torque_nm, s.ground_clearance_mm, s.payload_capacity_kg,
      s.engine_type, s.gearbox, s.airbags_count, s.battery_position, s.motor_position,
      s.typical_scrap_weight_kg, s.major_assemblies, s.high_value_parts, s.known_salvage_demand
    FROM vehicle_variants v
    JOIN vehicle_models mod ON v.model_id = mod.model_id
    JOIN vehicle_manufacturers m ON mod.manufacturer_id = m.manufacturer_id
    LEFT JOIN vehicle_specifications s ON v.variant_id = s.variant_id
    ORDER BY m.manufacturer_name, mod.model_name, v.variant_name
  `);

  return rows.map((row): FlatVehicleRecord => ({
    Manufacturer: row.manufacturer_name,
    Model: row.model_name,
    Variant: row.variant_name,
    Category: row.category,
    Body_Type: row.body_type,
    Fuel_Type: row.fuel_type,
    Engine_CC: row.engine_cc ?? 'N/A',
    Battery_Capacity_kWh: row.battery_capacity_kwh ?? 'N/A',
    Transmission: row.transmission,
    Drive_Type: row.drive_type,
    Seating: row.seating_capacity,
    Status: row.status,
    Official_Model_URL: row.official_model_url,
    Source: row.source ?? '',
    Power_PS: row.power_ps ?? 'N/A',
    Torque_Nm: row.torque_nm ?? 'N/A',
    Ground_Clearance_mm: row.ground_clearance_mm ?? 'N/A',
    Payload_Capacity_kg: row.payload_capacity_kg ?? 'N/A',
    Variant_ID: row.variant_id,
    Model_ID: row.model_id,
    Manufacturer_ID: row.manufacturer_id,
    OEM_Status: row.oem_status,
    Engine_Type: row.engine_type ?? 'N/A Engine',
    Gearbox: row.gearbox ?? row.transmission ?? 'N/A Gearbox',
    Airbags_Count: row.airbags_count ?? (row.category === 'Two-Wheeler' ? 0 : 2),
    Battery_Position: row.battery_position ?? (row.fuel_type === 'Electric' ? 'Underfloor Chassis Structural Pack' : 'Front Engine Bay 12V'),
    Motor_Position: row.motor_position ?? (row.fuel_type === 'Electric' ? 'Front/Rear Axle Traction Motor' : 'N/A (ICE Powertrain)'),
    Typical_Scrap_Weight_kg: row.typical_scrap_weight_kg ?? 'N/A',
    Major_Assemblies: row.major_assemblies ?? 'Engine Block, Transmission Unit, Steering Column, Suspension Subframe',
    High_Value_Parts: row.high_value_parts ?? 'Catalytic Converter, Electronic Control Unit (ECU), Touchscreen Head Unit, Alloy Wheels',
    Known_Salvage_Demand: row.known_salvage_demand ?? 'High (Doors, Headlamps, Engine Spares & Body Panels)',
  }));
}

function slug(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20);
}

// Inserts (or updates, if the variant already exists) a flat record across
// the three normalized tables in a single transaction. Used by both the
// manual "Add Record" UI flow and the automated daily extraction script.
export async function upsertFlatRecord(record: FlatVehicleRecord): Promise<{ variantId: string }> {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Manufacturer — find by name, or create.
    let manufacturerId = record.Manufacturer_ID;
    if (!manufacturerId) {
      const [existing] = await conn.query<RowDataPacket[]>(
        'SELECT manufacturer_id FROM vehicle_manufacturers WHERE manufacturer_name = ? LIMIT 1',
        [record.Manufacturer]
      );
      if (existing.length > 0) {
        manufacturerId = existing[0].manufacturer_id;
      } else {
        manufacturerId = `OEM_${slug(record.Manufacturer)}`;
        await conn.query(
          `INSERT INTO vehicle_manufacturers (manufacturer_id, manufacturer_name, website, country, category, oem_status)
           VALUES (?, ?, ?, ?, ?, 'Active Operational')
           ON DUPLICATE KEY UPDATE manufacturer_name = VALUES(manufacturer_name)`,
          [manufacturerId, record.Manufacturer, record.Official_Model_URL || 'https://www.adwitix.com', 'India', record.Category]
        );
      }
    }

    // 2. Model — find by (manufacturer, model_name), or create.
    let modelId = record.Model_ID;
    if (!modelId) {
      const [existing] = await conn.query<RowDataPacket[]>(
        'SELECT model_id FROM vehicle_models WHERE manufacturer_id = ? AND model_name = ? LIMIT 1',
        [manufacturerId, record.Model]
      );
      if (existing.length > 0) {
        modelId = existing[0].model_id;
      } else {
        modelId = `MOD_${slug(record.Manufacturer)}_${slug(record.Model)}`.slice(0, 32);
        await conn.query(
          `INSERT INTO vehicle_models (model_id, manufacturer_id, model_name, category, body_type, launch_date, discontinued_date, official_model_url)
           VALUES (?, ?, ?, ?, ?, CURDATE(), 'N/A', ?)
           ON DUPLICATE KEY UPDATE model_name = VALUES(model_name)`,
          [modelId, manufacturerId, record.Model, record.Category, record.Body_Type, record.Official_Model_URL || 'https://www.adwitix.com']
        );
      }
    }

    // 3. Variant — upsert by variant_id (generated if not supplied).
    const variantId = record.Variant_ID || `VAR_${slug(record.Model)}_${slug(record.Variant)}`.slice(0, 32);
    await conn.query(
      `INSERT INTO vehicle_variants (variant_id, model_id, variant_name, fuel_type, transmission, drive_type, seating_capacity, engine_cc, battery_capacity_kwh, status, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         variant_name = VALUES(variant_name), fuel_type = VALUES(fuel_type), transmission = VALUES(transmission),
         drive_type = VALUES(drive_type), seating_capacity = VALUES(seating_capacity), engine_cc = VALUES(engine_cc),
         battery_capacity_kwh = VALUES(battery_capacity_kwh), status = VALUES(status), source = VALUES(source)`,
      [
        variantId, modelId, record.Variant, record.Fuel_Type, record.Transmission, record.Drive_Type,
        record.Seating || 5, record.Engine_CC || 'N/A', record.Battery_Capacity_kWh || 'N/A',
        record.Status || 'Current', record.Source || 'Live API Submission',
      ]
    );

    // 4. Specification — upsert by variant_id.
    await conn.query(
      `INSERT INTO vehicle_specifications (
         variant_id, power_ps, torque_nm, ground_clearance_mm, payload_capacity_kg,
         engine_type, gearbox, airbags_count, battery_position, motor_position,
         typical_scrap_weight_kg, major_assemblies, high_value_parts, known_salvage_demand
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         power_ps = VALUES(power_ps), torque_nm = VALUES(torque_nm), ground_clearance_mm = VALUES(ground_clearance_mm),
         payload_capacity_kg = VALUES(payload_capacity_kg), engine_type = VALUES(engine_type), gearbox = VALUES(gearbox),
         airbags_count = VALUES(airbags_count), battery_position = VALUES(battery_position), motor_position = VALUES(motor_position),
         typical_scrap_weight_kg = VALUES(typical_scrap_weight_kg), major_assemblies = VALUES(major_assemblies),
         high_value_parts = VALUES(high_value_parts), known_salvage_demand = VALUES(known_salvage_demand)`,
      [
        variantId,
        String(record.Power_PS ?? 'N/A'), String(record.Torque_Nm ?? 'N/A'),
        String(record.Ground_Clearance_mm ?? 'N/A'), String(record.Payload_Capacity_kg ?? 'N/A'),
        record.Engine_Type ?? null, record.Gearbox ?? null, String(record.Airbags_Count ?? ''),
        record.Battery_Position ?? null, record.Motor_Position ?? null,
        Number(record.Typical_Scrap_Weight_kg) || 1100,
        record.Major_Assemblies ?? null, record.High_Value_Parts ?? null, record.Known_Salvage_Demand ?? null,
      ]
    );

    await conn.commit();
    return { variantId };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

function toRiverFeed(row: RowDataPacket): CommodityRiverFeed {
  return {
    feed_id: row.feed_id,
    timestamp: row.timestamp,
    category: row.category,
    item_name: row.item_name,
    unit: row.unit,
    rate_inr: Number(row.rate_inr),
    market_source: row.market_source,
    quality_grade: row.quality_grade,
    verification_status: row.verification_status,
  };
}

export async function getRiverFeeds(): Promise<CommodityRiverFeed[]> {
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM commodity_river ORDER BY timestamp DESC'
  );
  return rows.map(toRiverFeed);
}

export async function replaceRiverFeeds(feeds: CommodityRiverFeed[]): Promise<void> {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const f of feeds) {
      await conn.query(
        `INSERT INTO commodity_river (feed_id, timestamp, category, item_name, unit, rate_inr, market_source, quality_grade, verification_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           timestamp = VALUES(timestamp), rate_inr = VALUES(rate_inr), market_source = VALUES(market_source),
           quality_grade = VALUES(quality_grade), verification_status = VALUES(verification_status)`,
        [f.feed_id, f.timestamp, f.category, f.item_name, f.unit, f.rate_inr, f.market_source, f.quality_grade, f.verification_status]
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function getValuationHistory(variantId?: string): Promise<ValuationHistoryRecord[]> {
  const sql = `
    SELECT vh.*, vm.variant_name, vm.oem_name
    FROM valuation_history vh
    LEFT JOIN vw_canonical_vehicle_master vm ON vh.variant_id = vm.variant_id
    ${variantId ? 'WHERE vh.variant_id = ?' : ''}
    ORDER BY vh.date_timestamp DESC
  `;
  const [rows] = await getPool().query<RowDataPacket[]>(sql, variantId ? [variantId] : []);
  return rows.map((row): ValuationHistoryRecord => ({
    history_id: row.history_id,
    date_timestamp: row.date_timestamp,
    variant_id: row.variant_id,
    variant_name: row.variant_name ?? row.variant_id,
    oem_name: row.oem_name ?? 'Unknown OEM',
    kerb_weight_kg: row.kerb_weight_kg,
    ferrous_value_inr: Number(row.ferrous_value_inr),
    non_ferrous_value_inr: Number(row.non_ferrous_value_inr),
    pgm_assemblies_value_inr: Number(row.pgm_assemblies_value_inr),
    total_recovery_value_trv_inr: Number(row.total_recovery_value_trv_inr),
    verification_flag: row.verification_flag,
  }));
}

export async function insertValuationHistory(record: ValuationHistoryRecord): Promise<void> {
  await getPool().query(
    `INSERT INTO valuation_history (history_id, date_timestamp, variant_id, kerb_weight_kg, ferrous_value_inr, non_ferrous_value_inr, pgm_assemblies_value_inr, total_recovery_value_trv_inr, verification_flag)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.history_id, record.date_timestamp, record.variant_id, record.kerb_weight_kg,
      record.ferrous_value_inr, record.non_ferrous_value_inr, record.pgm_assemblies_value_inr,
      record.total_recovery_value_trv_inr, record.verification_flag,
    ]
  );
}

// --- Extraction pipeline support (used by scripts/dailyExtract.ts) ---

export interface ExtractionSourceState {
  sourceUrl: string;
  lastContentHash: string | null;
  lastVariantId: string | null;
}

export async function getExtractionSourceState(sourceUrl: string): Promise<ExtractionSourceState | null> {
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT source_url, last_content_hash, last_variant_id FROM extraction_sources WHERE source_url = ? LIMIT 1',
    [sourceUrl]
  );
  if (rows.length === 0) return null;
  return {
    sourceUrl: rows[0].source_url,
    lastContentHash: rows[0].last_content_hash,
    lastVariantId: rows[0].last_variant_id,
  };
}

export async function recordExtractionCheck(
  sourceUrl: string,
  manufacturerName: string,
  modelHint: string,
  contentHash: string,
  changed: boolean,
  variantId: string | null
): Promise<void> {
  await getPool().query(
    `INSERT INTO extraction_sources (source_url, manufacturer_name, model_hint, last_content_hash, last_checked_at, last_changed_at, last_variant_id)
     VALUES (?, ?, ?, ?, NOW(), ${changed ? 'NOW()' : 'NULL'}, ?)
     ON DUPLICATE KEY UPDATE
       last_content_hash = VALUES(last_content_hash),
       last_checked_at = NOW(),
       last_changed_at = ${changed ? 'NOW()' : 'last_changed_at'},
       last_variant_id = VALUES(last_variant_id)`,
    [sourceUrl, manufacturerName, modelHint, contentHash, variantId]
  );
}

export async function insertSystemAlert(
  alertType: string,
  severity: 'INFO' | 'WARNING' | 'CRITICAL',
  source: string,
  message: string
): Promise<void> {
  await getPool().query<ResultSetHeader>(
    'INSERT INTO system_alerts (alert_type, severity, source, message) VALUES (?, ?, ?, ?)',
    [alertType, severity, source, message]
  );
}
