import {
  collection,
  getDocs,
  setDoc,
  doc,
  writeBatch
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { FlatVehicleRecord } from '../types';
import { FALLBACK_CARWALE_MODELS, CarWaleScraperService } from './carwaleScraper.service';
import { generateCanonicalId } from '../data/canonicalData';
import { normalizeBrandName } from '../utils/brandNormalizer';

export enum FirestoreOperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: FirestoreOperationType;
  path: string | null;
  timestamp: string;
}

export function handleFirestoreError(error: unknown, operationType: FirestoreOperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    timestamp: new Date().toISOString(),
  };
  console.error('🔥 [Firestore Vehicle Service Error]:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export class FirebaseVehicleService {
  private collectionName = 'vehicle_records';

  /**
   * Converts CarWale raw scraped models array into FlatVehicleRecord objects
   */
  public buildFlatRecordsFromCarWaleModels(): FlatVehicleRecord[] {
    const scraper = new CarWaleScraperService();
    const records: FlatVehicleRecord[] = [];

    for (const model of FALLBACK_CARWALE_MODELS) {
      for (const variant of model.variants) {
        const flat = scraper.convertToFlatRecord(model, variant);
        const mfgClean = normalizeBrandName(flat.Manufacturer);
        const canonicalId = generateCanonicalId(mfgClean, flat.Model, flat.Variant, flat.Fuel_Type, flat.Transmission);

        records.push({
          Canonical_Vehicle_ID: canonicalId,
          Variant_ID: flat.Variant_ID,
          Category: flat.Category,
          Manufacturer: mfgClean,
          Model: flat.Model,
          Variant: flat.Variant,
          Body_Type: flat.Body_Type,
          Fuel_Type: flat.Fuel_Type,
          Engine_CC: flat.Engine_CC || 'N/A',
          Battery_Capacity_kWh: flat.Battery_Capacity_kWh || 'N/A',
          Transmission: flat.Transmission,
          Drive_Type: flat.Drive_Type,
          Seating: flat.Seating,
          Power_PS: String(flat.Power_PS || '100 PS'),
          Torque_Nm: String(flat.Torque_Nm || '150 Nm'),
          Official_Model_URL: flat.Official_Model_URL,
          Typical_Scrap_Weight_kg: Number(flat.Typical_Scrap_Weight_kg) || 1200,
          Major_Assemblies: flat.Major_Assemblies,
          High_Value_Parts: flat.High_Value_Parts,
          Known_Salvage_Demand: flat.Known_Salvage_Demand,
          Status: flat.Status,
          Source: 'Firebase Firestore Master Dataset',
          Source_Confidence: flat.Source_Confidence,
          Is_Fallback: true,
          Data_Source: 'fallback',
          Data_Source_Label: 'Firebase Firestore Master Dataset',
        });
      }
    }

    return records;
  }

  /**
   * Seeds the primary Indian Automotive fallback dataset into Firebase Firestore if empty.
   */
  public async ensureSeededInFirestore(): Promise<FlatVehicleRecord[]> {
    const path = this.collectionName;
    try {
      const snapshot = await getDocs(collection(db, this.collectionName));

      if (!snapshot.empty) {
        const existingRecords = snapshot.docs.map(doc => doc.data() as FlatVehicleRecord);
        console.log(`🔥 [Firebase Engine] Loaded ${existingRecords.length} vehicle records directly from Firebase Firestore.`);
        return existingRecords;
      }

      console.log('🔥 [Firebase Engine] Firestore collection empty. Seeding master Indian vehicle dataset into Firebase Firestore...');
      const fallbackRecords = this.buildFlatRecordsFromCarWaleModels();

      // Write in batches of 400 (Firestore limit is 500 per batch)
      const batchSize = 400;
      for (let i = 0; i < fallbackRecords.length; i += batchSize) {
        const batch = writeBatch(db);
        const chunk = fallbackRecords.slice(i, i + batchSize);

        for (const record of chunk) {
          const docId = record.Variant_ID || (record.Canonical_Vehicle_ID ? record.Canonical_Vehicle_ID.replace(/[^a-zA-Z0-9_-]/g, '_') : `DOC_${Date.now()}`);
          const docRef = doc(db, this.collectionName, docId);
          batch.set(docRef, record, { merge: true });
        }

        await batch.commit();
      }

      console.log(`🔥 [Firebase Engine] Successfully seeded ${fallbackRecords.length} records into Firebase Firestore.`);
      return fallbackRecords;
    } catch (err) {
      handleFirestoreError(err, FirestoreOperationType.GET, path);
    }
  }

  /**
   * Retrieves all vehicle records directly from Firebase Firestore
   */
  public async getVehicleRecords(): Promise<FlatVehicleRecord[]> {
    return this.ensureSeededInFirestore();
  }

  /**
   * Persists or updates a vehicle record directly in Firebase Firestore
   */
  public async saveVehicleRecord(record: FlatVehicleRecord): Promise<void> {
    const docId = record.Variant_ID || (record.Canonical_Vehicle_ID ? record.Canonical_Vehicle_ID.replace(/[^a-zA-Z0-9_-]/g, '_') : `DOC_${Date.now()}`);
    const path = `${this.collectionName}/${docId}`;
    try {
      const docRef = doc(db, this.collectionName, docId);
      await setDoc(docRef, {
        ...record,
        Data_Source: 'fallback',
        Data_Source_Label: 'Firebase Firestore Live Record',
        updated_at: new Date().toISOString(),
      }, { merge: true });
      console.log(`🔥 [Firebase Engine] Persisted record ${docId} to Firebase Firestore.`);
    } catch (err) {
      handleFirestoreError(err, FirestoreOperationType.WRITE, path);
    }
  }
}
