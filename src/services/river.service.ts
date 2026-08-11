import { RiverRepository } from '../repositories/river.repository';

export class RiverService {
  private repo: RiverRepository;

  constructor() {
    this.repo = new RiverRepository();
  }

  async getAllFeeds() {
    return this.repo.getAllFeeds();
  }

  async getAllRecipes() {
    return this.repo.getAllRecipes();
  }

  async getAllValuationHistory() {
    return this.repo.getAllValuationHistory();
  }

  async addFeed(data: {
    feed_id?: string;
    category: string;
    item_name: string;
    unit?: string;
    rate_inr: number;
    market_source: string;
    quality_grade?: string;
    verification_status?: string;
  }) {
    const feedId = data.feed_id || `RIV_${Date.now().toString().slice(-6)}`;
    return this.repo.addFeed({
      ...data,
      feed_id: feedId,
    });
  }

  async saveValuationSnapshot(data: {
    variant_id: string;
    kerb_weight_kg: number;
    ferrous_value_inr: number;
    non_ferrous_value_inr: number;
    pgm_assemblies_value_inr: number;
    total_recovery_value_trv_inr: number;
    verification_flag?: string;
  }) {
    const historyId = `VAL_HIST_${Date.now().toString().slice(-6)}`;
    return this.repo.saveValuationHistory({
      ...data,
      history_id: historyId,
    });
  }
}
