-- =============================================================================
-- ADWITIX Vehicle Intelligence Platform - Canonical MySQL Database Schema
-- Dialect: MySQL 8.0+ / MariaDB 10.5+ / Cloud SQL for MySQL / Amazon RDS
-- Engine: InnoDB | Character Set: utf8mb4 | Collation: utf8mb4_unicode_ci
-- Created: August 2026
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `adwitix_vehicle_db` 
  DEFAULT CHARACTER SET utf8mb4 
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `adwitix_vehicle_db`;

-- -----------------------------------------------------------------------------
-- Table 1: vehicle_manufacturers (OEM Master)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `vehicle_manufacturers` (
  `manufacturer_id` VARCHAR(32) NOT NULL,
  `manufacturer_name` VARCHAR(128) NOT NULL,
  `website` VARCHAR(255) NOT NULL,
  `country` VARCHAR(64) NOT NULL DEFAULT 'India',
  `category` VARCHAR(64) NOT NULL,
  `oem_status` VARCHAR(64) NOT NULL DEFAULT 'Active Operational',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`manufacturer_id`),
  KEY `idx_oem_name` (`manufacturer_name`),
  KEY `idx_oem_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table 2: vehicle_models (Model Hierarchy)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `vehicle_models` (
  `model_id` VARCHAR(32) NOT NULL,
  `manufacturer_id` VARCHAR(32) NOT NULL,
  `model_name` VARCHAR(128) NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `body_type` VARCHAR(64) NOT NULL,
  `launch_date` DATE DEFAULT NULL,
  `discontinued_date` VARCHAR(32) DEFAULT 'N/A',
  `official_model_url` VARCHAR(255) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`model_id`),
  KEY `idx_model_oem` (`manufacturer_id`),
  KEY `idx_model_name` (`model_name`),
  KEY `idx_model_body` (`body_type`),
  CONSTRAINT `fk_models_manufacturer` FOREIGN KEY (`manufacturer_id`) 
    REFERENCES `vehicle_manufacturers` (`manufacturer_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table 3: vehicle_variants (Trim Variants)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `vehicle_variants` (
  `variant_id` VARCHAR(32) NOT NULL,
  `model_id` VARCHAR(32) NOT NULL,
  `variant_name` VARCHAR(128) NOT NULL,
  `fuel_type` VARCHAR(32) NOT NULL,
  `transmission` VARCHAR(32) NOT NULL,
  `drive_type` VARCHAR(32) NOT NULL DEFAULT 'FWD',
  `seating_capacity` INT NOT NULL DEFAULT 5,
  `engine_cc` VARCHAR(32) DEFAULT NULL,
  `battery_capacity_kwh` VARCHAR(32) DEFAULT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'Current',
  `source` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`variant_id`),
  KEY `idx_variant_model` (`model_id`),
  KEY `idx_variant_fuel` (`fuel_type`),
  KEY `idx_variant_status` (`status`),
  CONSTRAINT `fk_variants_model` FOREIGN KEY (`model_id`) 
    REFERENCES `vehicle_models` (`model_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table 4: vehicle_specifications (Technical & Salvage Parameters)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `vehicle_specifications` (
  `spec_id` BIGINT UNSIGNED AUTO_INCREMENT NOT NULL,
  `variant_id` VARCHAR(32) NOT NULL,
  `power_ps` VARCHAR(32) DEFAULT NULL,
  `torque_nm` VARCHAR(32) DEFAULT NULL,
  `fuel_tank_l` VARCHAR(16) DEFAULT NULL,
  `kerb_weight_kg` INT DEFAULT NULL,
  `ground_clearance_mm` VARCHAR(32) DEFAULT NULL,
  `tyres` VARCHAR(64) DEFAULT NULL,
  `payload_capacity_kg` VARCHAR(32) DEFAULT NULL,
  `engine_type` VARCHAR(128) DEFAULT NULL,
  `gearbox` VARCHAR(128) DEFAULT NULL,
  `airbags_count` VARCHAR(16) DEFAULT NULL,
  `battery_position` VARCHAR(128) DEFAULT NULL,
  `motor_position` VARCHAR(128) DEFAULT NULL,
  `typical_scrap_weight_kg` INT NOT NULL DEFAULT 1000,
  `major_assemblies` TEXT DEFAULT NULL,
  `high_value_parts` TEXT DEFAULT NULL,
  `known_salvage_demand` VARCHAR(64) DEFAULT 'Medium',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`spec_id`),
  UNIQUE KEY `uk_spec_variant` (`variant_id`),
  KEY `idx_scrap_weight` (`typical_scrap_weight_kg`),
  CONSTRAINT `fk_specs_variant` FOREIGN KEY (`variant_id`)
    REFERENCES `vehicle_variants` (`variant_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table 5: commodity_river (Daily Scrap Mandi & Precious Metal Feeds)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `commodity_river` (
  `feed_id` VARCHAR(32) NOT NULL,
  `timestamp` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `category` VARCHAR(64) NOT NULL,
  `item_name` VARCHAR(128) NOT NULL,
  `unit` VARCHAR(32) NOT NULL DEFAULT '₹/kg',
  `rate_inr` DECIMAL(12,2) NOT NULL,
  `market_source` VARCHAR(255) NOT NULL,
  `quality_grade` VARCHAR(128) DEFAULT NULL,
  `verification_status` VARCHAR(32) NOT NULL DEFAULT 'Verified',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`feed_id`),
  KEY `idx_river_category` (`category`),
  KEY `idx_river_timestamp` (`timestamp`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table 6: valuation_recipes (Super-Admin Locked Concoction Formulas)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `valuation_recipes` (
  `recipe_id` VARCHAR(32) NOT NULL,
  `archetype_name` VARCHAR(64) NOT NULL,
  `steel_fraction` DECIMAL(5,4) NOT NULL DEFAULT 0.6500,
  `aluminum_fraction` DECIMAL(5,4) NOT NULL DEFAULT 0.1200,
  `copper_fraction` DECIMAL(5,4) NOT NULL DEFAULT 0.0300,
  `pgm_base_value_inr` DECIMAL(12,2) NOT NULL DEFAULT 15500.00,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_updated_by` VARCHAR(128) NOT NULL DEFAULT 'Super-Admin System',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`recipe_id`),
  UNIQUE KEY `uk_archetype` (`archetype_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table 7: valuation_history (Daily Unidirectional Recovery Snapshots)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `valuation_history` (
  `history_id` VARCHAR(32) NOT NULL,
  `date_timestamp` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `variant_id` VARCHAR(32) NOT NULL,
  `kerb_weight_kg` INT NOT NULL,
  `ferrous_value_inr` DECIMAL(12,2) NOT NULL,
  `non_ferrous_value_inr` DECIMAL(12,2) NOT NULL,
  `pgm_assemblies_value_inr` DECIMAL(12,2) NOT NULL,
  `total_recovery_value_trv_inr` DECIMAL(12,2) NOT NULL,
  `verification_flag` VARCHAR(64) NOT NULL DEFAULT 'Clean Water (100% Verified)',
  PRIMARY KEY (`history_id`),
  KEY `idx_history_variant` (`variant_id`),
  KEY `idx_history_date` (`date_timestamp`),
  CONSTRAINT `fk_history_variant` FOREIGN KEY (`variant_id`) 
    REFERENCES `vehicle_variants` (`variant_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table 8: system_alerts (Quarantine & Data Verification Alerts)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `system_alerts` (
  `alert_id` BIGINT UNSIGNED AUTO_INCREMENT NOT NULL,
  `alert_type` VARCHAR(64) NOT NULL,
  `severity` ENUM('INFO', 'WARNING', 'CRITICAL') NOT NULL DEFAULT 'INFO',
  `source` VARCHAR(128) NOT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('OPEN', 'RESOLVED', 'QUARANTINED') NOT NULL DEFAULT 'OPEN',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`alert_id`),
  KEY `idx_alert_severity` (`severity`),
  KEY `idx_alert_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table 9: extraction_sources (Daily Differential Web Monitoring State)
-- Tracks a content hash per monitored OEM source URL so the daily extraction
-- job can skip re-parsing (and re-spending AI calls on) pages that haven't
-- structurally changed since the last run.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `extraction_sources` (
  `source_url` VARCHAR(512) NOT NULL,
  `manufacturer_name` VARCHAR(128) NOT NULL,
  `model_hint` VARCHAR(128) DEFAULT NULL,
  `last_content_hash` CHAR(64) DEFAULT NULL,
  `last_checked_at` DATETIME DEFAULT NULL,
  `last_changed_at` DATETIME DEFAULT NULL,
  `last_variant_id` VARCHAR(32) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`source_url`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- SEED DATA INGESTION
-- =============================================================================

-- Seed OEMs
INSERT IGNORE INTO `vehicle_manufacturers` (`manufacturer_id`, `manufacturer_name`, `website`, `country`, `category`, `oem_status`) VALUES
('OEM_MARUTI', 'Maruti Suzuki India Ltd', 'https://www.marutisuzuki.com', 'India', 'Passenger Vehicle', 'Active Operational'),
('OEM_TATA_PV', 'Tata Motors Passenger Vehicles', 'https://ev.tatamotors.com', 'India', 'Passenger Vehicle', 'Active Operational'),
('OEM_MAHINDRA', 'Mahindra & Mahindra Auto', 'https://auto.mahindra.com', 'India', 'Passenger Vehicle', 'Active Operational'),
('OEM_TATA_CV', 'Tata Motors Commercial Vehicles', 'https://commercialvehicles.tatamotors.com', 'India', 'Commercial Vehicle', 'Active Operational');

-- Seed Models
INSERT IGNORE INTO `vehicle_models` (`model_id`, `manufacturer_id`, `model_name`, `category`, `body_type`, `launch_date`, `discontinued_date`, `official_model_url`) VALUES
('MOD_SWIFT', 'OEM_MARUTI', 'Swift', 'Passenger Vehicle', 'Hatchback', '2024-05-09', 'N/A', 'https://www.marutisuzuki.com/swift'),
('MOD_NEXON_EV', 'OEM_TATA_PV', 'Nexon EV', 'Passenger Vehicle', 'SUV', '2023-09-14', 'N/A', 'https://ev.tatamotors.com/nexon'),
('MOD_THAR_ROXX', 'OEM_MAHINDRA', 'Thar Roxx', 'Passenger Vehicle', 'SUV', '2024-08-15', 'N/A', 'https://auto.mahindra.com/thar-roxx'),
('MOD_ACE_EV', 'OEM_TATA_CV', 'Ace EV 2.0', 'Commercial Vehicle', 'SCV Cargo', '2023-05-01', 'N/A', 'https://commercialvehicles.tatamotors.com/ace-ev');

-- Seed Trim Variants
INSERT IGNORE INTO `vehicle_variants` (`variant_id`, `model_id`, `variant_name`, `fuel_type`, `transmission`, `drive_type`, `seating_capacity`, `engine_cc`, `battery_capacity_kwh`, `status`, `source`) VALUES
('VAR_SWIFT_ZXI', 'MOD_SWIFT', 'ZXi+ AMT', 'Petrol', 'AMT', 'FWD', 5, '1197cc Z-Series', 'N/A', 'Current', 'Maruti Suzuki Official Brochure'),
('VAR_NEXON_EV_45', 'MOD_NEXON_EV', 'Empowered+ 45 kWh', 'Electric', 'Direct Drive', 'FWD', 5, 'N/A', '45 kWh', 'Current', 'Tata Motors EV Technical Sheet'),
('VAR_THAR_ROXX_4X4', 'MOD_THAR_ROXX', 'AX7L Diesel 4x4 AT', 'Diesel', 'Automatic', '4WD', 5, '2184cc mHawk', 'N/A', 'Current', 'Mahindra Official Press Release'),
('VAR_ACE_EV_CARGO', 'MOD_ACE_EV', 'Fleet Cargo Carrier', 'Electric', 'Direct Drive', 'RWD', 2, 'N/A', '21.3 kWh', 'Current', 'Tata CV Technical Index');

-- Seed Technical & Salvage Specs
INSERT IGNORE INTO `vehicle_specifications` (`variant_id`, `power_ps`, `torque_nm`, `fuel_tank_l`, `kerb_weight_kg`, `ground_clearance_mm`, `tyres`, `payload_capacity_kg`, `engine_type`, `gearbox`, `airbags_count`, `battery_position`, `motor_position`, `typical_scrap_weight_kg`, `major_assemblies`, `high_value_parts`, `known_salvage_demand`) VALUES
('VAR_SWIFT_ZXI', '82 PS', '112 Nm', '37', 920, '163', '165/80 R14', 'N/A', 'Z12E 3-Cylinder Naturally Aspirated Petrol', '5-Speed AMT', '2', 'Engine Bay 12V', 'N/A', 920, 'Z12E 3-Cyl Engine, 5-Speed AMT Actuator, Front Axles', 'Catalytic Converter, Smartplay Pro+ Head Unit, Alloy Wheels', 'High'),
('VAR_NEXON_EV_45', '150 PS', '215 Nm', 'N/A', 1400, '190', '215/60 R16', 'N/A', 'Permanent Magnet Synchronous Motor (PMSM)', 'Direct Drive', '6', 'Underfloor Structural Pack', 'Front Axle PMSM Traction Motor', 1400, '45 kWh LFP Battery Enclosure, Permanent Magnet Synch Motor', 'BMS Master Module, High Voltage Inverter, Touch Infotainment', 'Very High'),
('VAR_THAR_ROXX_4X4', '175 PS', '370 Nm', '57', 1950, '219', '255/65 R18', 'N/A', '2.2L mHawk Turbo-Diesel Inline-4', '6-Speed AISIN Torque Converter Automatic', '6', 'Engine Bay 12V', 'N/A', 1950, '2.2L mHawk Turbo Diesel, 6-Speed AISIN AT, Transfer Case', 'DPF Assembly, Front/Rear Live Axles, ADAS Radar Sensor', 'High'),
('VAR_ACE_EV_CARGO', '36 PS', '130 Nm', 'N/A', 1250, '160', '145/80 R12', '750 kg', 'Permanent Magnet Synchronous Motor (PMSM)', 'Direct Drive', '0', 'Underfloor Chassis Pack', 'Rear Axle Traction Motor', 1250, '21.3 kWh LFP Pack, Rear Traction Motor, Live Rear Axle', 'Inverter Power Module, Steel Cargo Container Frame, Steering Rack', 'Medium-High');

-- Seed Daily Commodity River Rates
INSERT IGNORE INTO `commodity_river` (`feed_id`, `category`, `item_name`, `unit`, `rate_inr`, `market_source`, `quality_grade`, `verification_status`) VALUES
('RIV_FER_01', 'Ferrous', 'HMS 1/2 Scrap (Delhi Mandi)', '₹/kg', 38.50, 'Delhi Steel Scrap Mandi Index', 'Heavy Melting Steel Grade 1', 'Verified'),
('RIV_FER_02', 'Ferrous', 'Cast Iron Engine Blocks', '₹/kg', 42.10, 'Mandigobindgarh Scrap Benchmark', 'Auto Engine Block Grade A', 'Verified'),
('RIV_NON_01', 'Non-Ferrous', 'MCX Aluminium Ingot Grade', '₹/kg', 218.40, 'Multi Commodity Exchange (MCX India)', 'Automotive Wheel Alloy Grade', 'Verified'),
('RIV_PGM_01', 'PGM Index', 'Platinum/Palladium Catalyst Benchmark', '₹/gram', 3450.00, 'JM London Fixing & Catalyst Index', 'High-Density Ceramic Catalyst', 'Verified');

-- Seed Concoction Valuation Recipes
INSERT IGNORE INTO `valuation_recipes` (`recipe_id`, `archetype_name`, `steel_fraction`, `aluminum_fraction`, `copper_fraction`, `pgm_base_value_inr`, `is_active`) VALUES
('REC_HATCHBACK', 'Hatchback', 0.6500, 0.1200, 0.0300, 18500.00, 1),
('REC_SUV', 'SUV', 0.6800, 0.1400, 0.0400, 24500.00, 1),
('REC_EV', 'Electric Vehicle', 0.4500, 0.2200, 0.0800, 35000.00, 1),
('REC_COMMERCIAL', 'Commercial Cargo', 0.7500, 0.0800, 0.0200, 14000.00, 1);

-- Seed Valuation Snapshots
INSERT IGNORE INTO `valuation_history` (`history_id`, `variant_id`, `kerb_weight_kg`, `ferrous_value_inr`, `non_ferrous_value_inr`, `pgm_assemblies_value_inr`, `total_recovery_value_trv_inr`, `verification_flag`) VALUES
('VAL_HIST_1001', 'VAR_SWIFT_ZXI', 920, 24794.00, 12450.00, 18500.00, 55744.00, 'Clean Water (100% Verified)'),
('VAL_HIST_1002', 'VAR_NEXON_EV_45', 1400, 29645.00, 48900.00, 32000.00, 110545.00, 'Clean Water (100% Verified)');

-- =============================================================================
-- HELPER VIEWS FOR DOWNSTREAM QUERYING & ANALYTICS
-- =============================================================================

-- View 1: Complete Canonical Vehicle Master View
CREATE OR REPLACE VIEW `vw_canonical_vehicle_master` AS
SELECT
  v.variant_id,
  m.manufacturer_name AS oem_name,
  mod.model_name,
  v.variant_name,
  mod.category,
  mod.body_type,
  v.fuel_type,
  v.transmission,
  v.drive_type,
  v.seating_capacity,
  v.engine_cc,
  v.battery_capacity_kwh,
  v.status AS variant_status,
  s.typical_scrap_weight_kg,
  s.power_ps,
  s.torque_nm,
  s.major_assemblies,
  s.high_value_parts,
  s.known_salvage_demand,
  mod.official_model_url
FROM `vehicle_variants` v
JOIN `vehicle_models` mod ON v.model_id = mod.model_id
JOIN `vehicle_manufacturers` m ON mod.manufacturer_id = m.manufacturer_id
LEFT JOIN `vehicle_specifications` s ON v.variant_id = s.variant_id;

-- View 2: Daily Material Concoction Summary
CREATE OR REPLACE VIEW `vw_daily_concoction_summary` AS
SELECT 
  vh.history_id,
  vh.date_timestamp,
  vm.oem_name,
  vm.model_name,
  vm.variant_name,
  vh.kerb_weight_kg,
  vh.ferrous_value_inr,
  vh.non_ferrous_value_inr,
  vh.pgm_assemblies_value_inr,
  vh.total_recovery_value_trv_inr,
  vh.verification_flag
FROM `valuation_history` vh
JOIN `vw_canonical_vehicle_master` vm ON vh.variant_id = vm.variant_id;

-- =============================================================================
-- END OF ADWITIX MYSQL DDL SCRIPT
-- =============================================================================
