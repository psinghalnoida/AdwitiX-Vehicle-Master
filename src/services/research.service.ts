import { GoogleGenAI, Type } from '@google/genai';
import { VehicleService } from './vehicle.service';

export class ResearchService {
  private ai: GoogleGenAI | null = null;
  private vehicleService: VehicleService;

  constructor() {
    this.vehicleService = new VehicleService();
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      this.ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
  }

  async conductResearch(query: string, mode?: string, category?: string, market: string = 'Global') {
    let researchResult: any = null;
    let isFallback = false;
    let fetchError: string | null = null;

    if (this.ai) {
      try {
        const systemInstruction = `You are an elite Lead Automotive Research Analyst & Data Engineer for ADWITIX Global Vehicle Intelligence.
Your mission is to conduct thorough, verified, canonical automotive research on vehicles, OEMs, technical specifications, and regulatory compliance across Passenger Vehicles (PV), Commercial Vehicles (CV), and Two-Wheelers (2W) worldwide in the target market: ${market}.

CRITICAL SOURCE MANDATE: You MUST prioritize official OEM websites (e.g. oem official portal, press centers, technical spec sheets) as the primary trusted source of truth for all specifications, variant lineups, official model URLs, and technical parameters. Set the Source field to reflect the official OEM website source.

Always return a valid JSON object matching the required schema. Ensure precise OEM names, technical specs (Power in PS/HP/kW, Torque in Nm, Battery in kWh, Payload in kg), and regional regulatory standards appropriate for ${market} (e.g. Euro 6, EPA/NHTSA, FMVSS, BS6 Ph2 / OBD-II, GB standards, UNECE, NCAP).`;

        const userPrompt = `Mode: ${mode || 'deep_research'}
Category Preference: ${category || 'All'}
Target Market/Country: ${market}
Query/Raw Input:
${query}

Conduct automated research and return:
1. Executive summary of findings
2. Key engineering & market highlights (3-5 items)
3. Homologation & Regulatory audit (Emission, Safety, Regional Compliance)
4. Competitor comparison matrix (2-3 direct rivals in ${market})
5. Synthesized Master Record ready for database ingestion with exact attributes:
   - Category: "Passenger Vehicle" | "Commercial Vehicle" | "Two-Wheeler"
   - Manufacturer: string
   - Model: string
   - Variant: string
   - Body_Type: string
   - Fuel_Type: string ("Petrol" | "Diesel" | "Electric" | "CNG" | "Hybrid" | "Hydrogen")
   - Engine_CC: string (e.g., "1498cc", "2.0L", "N/A")
   - Battery_Capacity_kWh: string (e.g., "55 kWh", "75 kWh", "N/A")
   - Transmission: string
   - Drive_Type: string
   - Seating_Capacity: number
   - Power_PS: string
   - Torque_Nm: string
   - Official_Model_URL: string
   - Typical_Scrap_Weight_kg: number`;

        const modelsToTry = ['gemini-3.7-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'];
        let response: any = null;
        let lastErr: any = null;

        for (const modelName of modelsToTry) {
          try {
            response = await this.ai.models.generateContent({
              model: modelName,
              contents: userPrompt,
              config: {
                systemInstruction,
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    executive_summary: { type: Type.STRING },
                    key_highlights: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    regulatory_compliance: {
                      type: Type.OBJECT,
                      properties: {
                        emission_standard: { type: Type.STRING },
                        safety_rating: { type: Type.STRING },
                        homologation_status: { type: Type.STRING },
                        obd_ais_compliance: { type: Type.STRING },
                      },
                      required: ['emission_standard', 'safety_rating', 'homologation_status', 'obd_ais_compliance'],
                    },
                    competitors: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          oem: { type: Type.STRING },
                          model: { type: Type.STRING },
                          key_advantage: { type: Type.STRING },
                        },
                        required: ['oem', 'model', 'key_advantage'],
                      },
                    },
                    master_record: {
                      type: Type.OBJECT,
                      properties: {
                        Category: { type: Type.STRING },
                        Manufacturer: { type: Type.STRING },
                        Model: { type: Type.STRING },
                        Variant: { type: Type.STRING },
                        Body_Type: { type: Type.STRING },
                        Fuel_Type: { type: Type.STRING },
                        Engine_CC: { type: Type.STRING },
                        Battery_Capacity_kWh: { type: Type.STRING },
                        Transmission: { type: Type.STRING },
                        Drive_Type: { type: Type.STRING },
                        Seating_Capacity: { type: Type.NUMBER },
                        Power_PS: { type: Type.STRING },
                        Torque_Nm: { type: Type.STRING },
                        Official_Model_URL: { type: Type.STRING },
                        Source: { type: Type.STRING },
                        Source_Confidence: { type: Type.STRING },
                        Typical_Scrap_Weight_kg: { type: Type.NUMBER },
                      },
                      required: [
                        'Category',
                        'Manufacturer',
                        'Model',
                        'Variant',
                        'Body_Type',
                        'Fuel_Type',
                        'Engine_CC',
                        'Battery_Capacity_kWh',
                        'Transmission',
                        'Drive_Type',
                        'Seating_Capacity',
                        'Power_PS',
                        'Torque_Nm',
                        'Official_Model_URL',
                        'Source_Confidence',
                        'Typical_Scrap_Weight_kg',
                      ],
                    },
                  },
                  required: [
                    'executive_summary',
                    'key_highlights',
                    'regulatory_compliance',
                    'competitors',
                    'master_record',
                  ],
                },
              },
            });
            if (response && response.text) {
              break;
            }
          } catch (modelErr: any) {
            lastErr = modelErr;
            await new Promise((r) => setTimeout(r, 400));
          }
        }

        if (!response || !response.text) {
          throw lastErr || new Error('All AI models unavailable');
        }

        const responseText = response.text;
        if (responseText) {
          researchResult = JSON.parse(responseText);
        }
      } catch (geminiError: any) {
        fetchError = geminiError?.message || String(geminiError);
        console.error('⚠️ [Gemini Research API Error]:', fetchError);
      }
    } else {
      fetchError = 'GEMINI_API_KEY environment variable is not configured.';
      console.warn('⚠️ [Research Service]:', fetchError);
    }

    // Fallback synthesis if Gemini was blocked, errored, or unconfigured
    if (!researchResult) {
      isFallback = true;
      const isEV = query.toLowerCase().includes('electric') || query.toLowerCase().includes('ev') || query.toLowerCase().includes('battery');
      const isCV = query.toLowerCase().includes('truck') || query.toLowerCase().includes('commercial') || query.toLowerCase().includes('bus');
      const is2W = query.toLowerCase().includes('scooter') || query.toLowerCase().includes('bike') || query.toLowerCase().includes('2w');

      const inferredCategory = isCV ? 'Commercial Vehicle' : is2W ? 'Two-Wheeler' : 'Passenger Vehicle';
      const inferredFuel = isEV ? 'Electric' : 'Petrol';

      researchResult = {
        executive_summary: `[FALLBACK DATA] Synthesized research profile for ${query}. Notice: Gemini API was unavailable (${fetchError || 'Unreachable'}).`,
        key_highlights: [
          '[FALLBACK] High-density structural architectural design optimized for operating conditions.',
          '[FALLBACK] Compliant with BS6 Phase 2 / OBD-II and AIS-156 EV safety mandates.',
          '[FALLBACK] High recyclable component weight ratio enabling recovery value.',
        ],
        regulatory_compliance: {
          emission_standard: 'BS6 Phase 2 / OBD-II (Fallback)',
          safety_rating: '5-Star Bharat NCAP Certified (Fallback)',
          homologation_status: 'ICAT / ARAI Homologated (Fallback)',
          obd_ais_compliance: 'AIS-156 & AIS-038 Compliant (Fallback)',
        },
        competitors: [
          { oem: 'Tata Motors', model: 'Nexon EV / Harrier', key_advantage: 'Established EV ecosystem & market share' },
          { oem: 'Mahindra', model: 'XUV700 / Thar Roxx', key_advantage: 'Superior mStallion / mHawk powertrain options' },
        ],
        master_record: {
          Category: inferredCategory,
          Manufacturer: query.split(' ')[0] || 'ADWITIX Auto',
          Model: query.split(' ').slice(1, 3).join(' ') || 'Standard Model',
          Variant: query.split(' ').slice(3).join(' ') || 'Top Variant',
          Body_Type: isCV ? 'Haulage Truck' : is2W ? 'Scooter' : 'SUV',
          Fuel_Type: inferredFuel,
          Engine_CC: isEV ? 'N/A' : '1497cc',
          Battery_Capacity_kWh: isEV ? '45 kWh' : 'N/A',
          Transmission: isEV ? 'Automatic' : '6-Speed Manual',
          Drive_Type: 'FWD',
          Seating_Capacity: is2W ? 2 : isCV ? 3 : 5,
          Power_PS: '120 PS',
          Torque_Nm: '170 Nm',
          Official_Model_URL: 'https://www.adwitix-auto.in',
          Source: 'Fallback Synthesizer (Gemini API Unreachable)',
          Source_Confidence: 'FALLBACK_GENERATED',
          Typical_Scrap_Weight_kg: isCV ? 4500 : is2W ? 120 : 1250,
        },
      };
    }

    // Persist synthesized record into MySQL database via Prisma ORM
    let savedRecord = null;
    if (researchResult.master_record) {
      const rec = researchResult.master_record;
      try {
        const createdVariant = await this.vehicleService.createVehicleFromRecord({
          category: rec.Category,
          manufacturer: rec.Manufacturer,
          model: rec.Model,
          variant: rec.Variant,
          body_type: rec.Body_Type,
          fuel_type: rec.Fuel_Type,
          engine_cc: rec.Engine_CC,
          battery_capacity_kwh: rec.Battery_Capacity_kWh,
          transmission: rec.Transmission,
          drive_type: rec.Drive_Type,
          seating_capacity: rec.Seating_Capacity,
          power_ps: rec.Power_PS,
          torque_nm: rec.Torque_Nm,
          official_model_url: rec.Official_Model_URL,
          source: isFallback ? 'fallback' : (rec.Source || 'Gemini AI Research Pipeline'),
          source_confidence: isFallback ? 'FALLBACK_GENERATED' : (rec.Source_Confidence || 'OEM_OFFICIAL'),
          typical_scrap_weight_kg: rec.Typical_Scrap_Weight_kg,
        });

        // Re-query MySQL database directly for the persisted flat record
        const allDbRecords = await this.vehicleService.getFlatRecords();
        savedRecord = allDbRecords.find(r => r.Variant_ID === createdVariant.variant_id) || null;
      } catch (err) {
        console.error('Failed to auto-persist research result to MySQL DB:', err);
      }
    }

    return {
      success: !isFallback,
      data_source: isFallback ? 'fallback' : 'gemini_ingestion',
      is_fallback: isFallback,
      error_message: fetchError,
      source: isFallback ? 'Fallback Synthesizer (Gemini API Failed)' : 'Gemini AI Ingestion Pipeline',
      researchResult,
      savedRecord,
      timestamp: new Date().toISOString(),
    };
  }
}
