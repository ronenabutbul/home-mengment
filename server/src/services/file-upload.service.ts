import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';
import { createReadStream } from 'fs';
import csv from 'csv-parser';

export interface OwnerData {
  name: string;
  email?: string;
  phone?: string;
  idNumber?: string;
  apartmentNumber?: string;
  buildingName?: string;
  floor?: number;
}

export class FileUploadService {
  /**
   * Parse Excel file (.xlsx, .xls) and extract owner data
   */
  async parseExcelFile(filePath: string): Promise<OwnerData[]> {
    try {
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      return this.mapExcelDataToOwners(data);
    } catch (error) {
      console.error('Error parsing Excel file:', error);
      throw new Error('Failed to parse Excel file');
    }
  }

  /**
   * Parse CSV file and extract owner data
   */
  async parseCSVFile(filePath: string): Promise<OwnerData[]> {
    return new Promise((resolve, reject) => {
      const results: any[] = [];

      createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', () => {
          try {
            const owners = this.mapCSVDataToOwners(results);
            resolve(owners);
          } catch (error) {
            reject(error);
          }
        })
        .on('error', (error) => {
          reject(error);
        });
    });
  }

  /**
   * Map Excel data to OwnerData format
   * Supports various column name variations (Hebrew/English)
   */
  private mapExcelDataToOwners(data: any[]): OwnerData[] {
    return data.map((row) => {
      // Try to find columns with various name variations
      const name = this.findColumn(row, ['שם', 'name', 'שם מלא', 'full name', 'שם פרטי', 'first name']);
      const email = this.findColumn(row, ['אימייל', 'email', 'מייל', 'mail']);
      const phone = this.findColumn(row, ['טלפון', 'phone', 'טלפון נייד', 'mobile', 'נייד']);
      const idNumber = this.findColumn(row, ['תעודת זהות', 'id number', 'ת.ז.', 'id', 'מספר זהות']);
      const apartmentNumber = this.findColumn(row, ['מספר דירה', 'apartment', 'דירה', 'apt', 'מספר', 'number']);
      const buildingName = this.findColumn(row, ['בניין', 'building', 'שם בניין', 'building name']);
      const floor = this.findColumn(row, ['קומה', 'floor', 'מפלס']);

      if (!name) {
        throw new Error('Name is required for all owners');
      }

      return {
        name: String(name).trim(),
        email: email ? String(email).trim() : undefined,
        phone: phone ? String(phone).trim() : undefined,
        idNumber: idNumber ? String(idNumber).trim() : undefined,
        apartmentNumber: apartmentNumber ? String(apartmentNumber).trim() : undefined,
        buildingName: buildingName ? String(buildingName).trim() : undefined,
        floor: floor ? parseInt(String(floor)) : undefined,
      };
    });
  }

  /**
   * Map CSV data to OwnerData format
   */
  private mapCSVDataToOwners(data: any[]): OwnerData[] {
    return this.mapExcelDataToOwners(data); // Same mapping logic
  }

  /**
   * Find column value by trying multiple possible column names
   */
  private findColumn(row: any, possibleNames: string[]): string | undefined {
    for (const name of possibleNames) {
      // Try exact match (case insensitive)
      const key = Object.keys(row).find(
        (k) => k.toLowerCase().trim() === name.toLowerCase().trim()
      );
      if (key && row[key]) {
        return row[key];
      }
    }
    return undefined;
  }

  /**
   * Validate owner data
   */
  validateOwnerData(owner: OwnerData): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!owner.name || owner.name.trim().length === 0) {
      errors.push('Name is required');
    }

    if (owner.email && !this.isValidEmail(owner.email)) {
      errors.push('Invalid email format');
    }

    if (owner.phone && !this.isValidPhone(owner.phone)) {
      errors.push('Invalid phone format');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate all owners data
   */
  validateOwnersData(owners: OwnerData[]): { valid: boolean; errors: Array<{ index: number; errors: string[] }> } {
    const allErrors: Array<{ index: number; errors: string[] }> = [];

    owners.forEach((owner, index) => {
      const validation = this.validateOwnerData(owner);
      if (!validation.valid) {
        allErrors.push({ index, errors: validation.errors });
      }
    });

    return {
      valid: allErrors.length === 0,
      errors: allErrors,
    };
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private isValidPhone(phone: string): boolean {
    // Remove common phone formatting characters
    const cleaned = phone.replace(/[\s\-\(\)]/g, '');
    // Check if it's a valid phone number (Israeli format: 10 digits starting with 0 or +972)
    return /^(\+972|0)[1-9]\d{8}$/.test(cleaned) || /^\d{9,10}$/.test(cleaned);
  }

  /**
   * Delete uploaded file
   */
  async deleteFile(filePath: string): Promise<void> {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error('Error deleting file:', error);
    }
  }
}

export const fileUploadService = new FileUploadService();

