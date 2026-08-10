import prisma from '../lib/prisma';
import { INITIAL_COMMODITY_FEEDS, INITIAL_VALUATION_HISTORY } from '../data/riverData';

export class RiverRepository {
  private static seedingPromise: Promise<void> | null = null;

  async ensureSeeded() {
    if (RiverRepository.seedingPromise) {
      return RiverRepository.seedingPromise;
    }

    RiverRepository.seedingPromise = this.doSeed();
    try {
      await RiverRepository.seedingPromise;
    } finally {
      RiverRepository.seedingPromise = null;
    }
  }

  private async doSeed() {
    try {
      const feedCount = await prisma.commodityRiver.count();
      if (feedCount === 0) {
        console.log('Seeding commodity river feeds...');
        for (const feed of INITIAL_COMMODITY_FEEDS) {
          await prisma.commodityRiver.upsert({
            where: { feed_id: feed.feed_id },
            update: {},
            create: {
              feed_id: feed.feed_id,
              category: feed.category,
              item_name: feed.item_name,
              unit: feed.unit || '₹/kg',
              rate_inr: feed.rate_inr,
              market_source: feed.market_source,
              quality_grade: feed.quality_grade || null,
              verification_status: feed.verification_status || 'Verified',
            },
          });
        }
      }

      const recipeCount = await prisma.valuationRecipe.count();
      if (recipeCount === 0) {
        console.log('Seeding valuation recipes...');
        const initialRecipes = [
          { recipe_id: 'REC_HATCHBACK', archetype_name: 'Hatchback', steel_fraction: 0.65, aluminum_fraction: 0.12, copper_fraction: 0.03, pgm_base_value_inr: 18500.0 },
          { recipe_id: 'REC_SUV', archetype_name: 'SUV', steel_fraction: 0.68, aluminum_fraction: 0.14, copper_fraction: 0.04, pgm_base_value_inr: 24500.0 },
          { recipe_id: 'REC_EV', archetype_name: 'Electric Vehicle', steel_fraction: 0.45, aluminum_fraction: 0.22, copper_fraction: 0.08, pgm_base_value_inr: 35000.0 },
          { recipe_id: 'REC_COMMERCIAL', archetype_name: 'Commercial Cargo', steel_fraction: 0.75, aluminum_fraction: 0.08, copper_fraction: 0.02, pgm_base_value_inr: 14000.0 },
        ];
        for (const rec of initialRecipes) {
          await prisma.valuationRecipe.upsert({
            where: { recipe_id: rec.recipe_id },
            update: {},
            create: rec,
          });
        }
      }
    } catch (err) {
      console.warn('Commodity river database seeding skipped (DB unreachable or error):', (err as Error).message);
    }
  }

  async getAllFeeds() {
    try {
      await this.ensureSeeded();
      const feeds = await prisma.commodityRiver.findMany({
        orderBy: { timestamp: 'desc' },
      });
      if (feeds.length > 0) {
        return feeds;
      }
    } catch (err) {
      console.warn('Database query failed, serving fallback commodity river feeds:', (err as Error).message);
    }

    return INITIAL_COMMODITY_FEEDS.map(feed => ({
      feed_id: feed.feed_id,
      timestamp: new Date(feed.timestamp),
      category: feed.category,
      item_name: feed.item_name,
      unit: feed.unit || '₹/kg',
      rate_inr: feed.rate_inr,
      market_source: feed.market_source,
      quality_grade: feed.quality_grade || null,
      verification_status: feed.verification_status || 'Verified',
      created_at: new Date(),
    }));
  }

  async getAllRecipes() {
    try {
      await this.ensureSeeded();
      return await prisma.valuationRecipe.findMany({
        orderBy: { archetype_name: 'asc' },
      });
    } catch (err) {
      console.warn('Database offline, serving fallback valuation recipes:', (err as Error).message);
      return [
        { recipe_id: 'REC_HATCHBACK', archetype_name: 'Hatchback', steel_fraction: 0.65, aluminum_fraction: 0.12, copper_fraction: 0.03, pgm_base_value_inr: 18500.0, is_active: true, last_updated_by: 'Super-Admin System', updated_at: new Date() },
        { recipe_id: 'REC_SUV', archetype_name: 'SUV', steel_fraction: 0.68, aluminum_fraction: 0.14, copper_fraction: 0.04, pgm_base_value_inr: 24500.0, is_active: true, last_updated_by: 'Super-Admin System', updated_at: new Date() },
        { recipe_id: 'REC_EV', archetype_name: 'Electric Vehicle', steel_fraction: 0.45, aluminum_fraction: 0.22, copper_fraction: 0.08, pgm_base_value_inr: 35000.0, is_active: true, last_updated_by: 'Super-Admin System', updated_at: new Date() },
        { recipe_id: 'REC_COMMERCIAL', archetype_name: 'Commercial Cargo', steel_fraction: 0.75, aluminum_fraction: 0.08, copper_fraction: 0.02, pgm_base_value_inr: 14000.0, is_active: true, last_updated_by: 'Super-Admin System', updated_at: new Date() },
      ];
    }
  }

  async getAllValuationHistory() {
    try {
      await this.ensureSeeded();
      return await prisma.valuationHistory.findMany({
        include: {
          variant: {
            include: {
              model: {
                include: {
                  manufacturer: true,
                },
              },
            },
          },
        },
        orderBy: { date_timestamp: 'desc' },
      });
    } catch (err) {
      console.warn('Database offline, serving fallback valuation history:', (err as Error).message);
      return INITIAL_VALUATION_HISTORY.map(hist => {
        return {
          history_id: hist.history_id,
          date_timestamp: new Date(hist.date_timestamp),
          variant_id: hist.variant_id,
          kerb_weight_kg: hist.kerb_weight_kg,
          ferrous_value_inr: hist.ferrous_value_inr,
          non_ferrous_value_inr: hist.non_ferrous_value_inr,
          pgm_assemblies_value_inr: hist.pgm_assemblies_value_inr,
          total_recovery_value_trv_inr: hist.total_recovery_value_trv_inr,
          verification_flag: hist.verification_flag || 'Clean Water (100% Verified)',
          variant: null,
        };
      });
    }
  }

  async addFeed(data: {
    feed_id: string;
    category: string;
    item_name: string;
    unit?: string;
    rate_inr: number;
    market_source: string;
    quality_grade?: string;
    verification_status?: string;
  }) {
    try {
      return await prisma.commodityRiver.upsert({
        where: { feed_id: data.feed_id },
        update: {
          category: data.category,
          item_name: data.item_name,
          unit: data.unit || '₹/kg',
          rate_inr: data.rate_inr,
          market_source: data.market_source,
          quality_grade: data.quality_grade || null,
          verification_status: data.verification_status || 'Verified',
          timestamp: new Date(),
        },
        create: {
          feed_id: data.feed_id,
          category: data.category,
          item_name: data.item_name,
          unit: data.unit || '₹/kg',
          rate_inr: data.rate_inr,
          market_source: data.market_source,
          quality_grade: data.quality_grade || null,
          verification_status: data.verification_status || 'Verified',
        },
      });
    } catch (err) {
      console.warn('addFeed DB fallback:', (err as Error).message);
      return {
        feed_id: data.feed_id,
        timestamp: new Date(),
        category: data.category,
        item_name: data.item_name,
        unit: data.unit || '₹/kg',
        rate_inr: data.rate_inr,
        market_source: data.market_source,
        quality_grade: data.quality_grade || null,
        verification_status: data.verification_status || 'Verified',
        created_at: new Date(),
      };
    }
  }

  async saveValuationHistory(data: {
    history_id: string;
    variant_id: string;
    kerb_weight_kg: number;
    ferrous_value_inr: number;
    non_ferrous_value_inr: number;
    pgm_assemblies_value_inr: number;
    total_recovery_value_trv_inr: number;
    verification_flag?: string;
  }) {
    try {
      return await prisma.valuationHistory.upsert({
        where: { history_id: data.history_id },
        update: {
          variant_id: data.variant_id,
          kerb_weight_kg: data.kerb_weight_kg,
          ferrous_value_inr: data.ferrous_value_inr,
          non_ferrous_value_inr: data.non_ferrous_value_inr,
          pgm_assemblies_value_inr: data.pgm_assemblies_value_inr,
          total_recovery_value_trv_inr: data.total_recovery_value_trv_inr,
          verification_flag: data.verification_flag || 'Clean Water (100% Verified)',
        },
        create: {
          history_id: data.history_id,
          variant_id: data.variant_id,
          kerb_weight_kg: data.kerb_weight_kg,
          ferrous_value_inr: data.ferrous_value_inr,
          non_ferrous_value_inr: data.non_ferrous_value_inr,
          pgm_assemblies_value_inr: data.pgm_assemblies_value_inr,
          total_recovery_value_trv_inr: data.total_recovery_value_trv_inr,
          verification_flag: data.verification_flag || 'Clean Water (100% Verified)',
        },
      });
    } catch (err) {
      console.warn('saveValuationHistory DB fallback:', (err as Error).message);
      return {
        history_id: data.history_id,
        date_timestamp: new Date(),
        variant_id: data.variant_id,
        kerb_weight_kg: data.kerb_weight_kg,
        ferrous_value_inr: data.ferrous_value_inr,
        non_ferrous_value_inr: data.non_ferrous_value_inr,
        pgm_assemblies_value_inr: data.pgm_assemblies_value_inr,
        total_recovery_value_trv_inr: data.total_recovery_value_trv_inr,
        verification_flag: data.verification_flag || 'Clean Water (100% Verified)',
      };
    }
  }
}
