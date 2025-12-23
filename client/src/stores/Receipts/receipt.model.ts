import { IReceipt, IReceiptItem } from './receipt.interface';

export class ReceiptItemModel implements IReceiptItem {
  id: string;
  receiptId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  sku?: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: IReceiptItem) {
    this.id = data.id;
    this.receiptId = data.receiptId;
    this.description = data.description;
    this.quantity = data.quantity;
    this.unitPrice = data.unitPrice;
    this.totalAmount = data.totalAmount;
    this.sku = data.sku;
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
  }
}

export class ReceiptModel implements IReceipt {
  id: string;
  number: number;
  apartmentId: string;
  amount: number;
  date: Date;
  description?: string;
  periodMonth?: number;
  periodYear?: number;
  taxDetails?: any;
  pdfPath?: string;
  createdAt: Date;
  updatedAt: Date;

  payerName?: string;
  payerIdNumber?: string;
  payerAddress?: string;
  payerPhone?: string;
  payerEmail?: string;
  payerFromOwner?: boolean;
  digitalSignature?: string;
  signaturePublicKey?: string;
  signatureAlgorithm?: string;
  signatureTimestamp?: Date;
  paymentPeriods?: Array<{ month: number; year: number }>;
  paymentMonths?: Array<{ month: number; year: number }>;
  paymentMethod?: string;
  paymentDate?: Date;
  paymentReference?: string;
  items?: ReceiptItemModel[];
  // Display fields
  apartmentNumber?: string;
  apartmentFloor?: number;
  buildingName?: string;
  buildingAddress?: string;
  ownerName?: string;
  ownerEmail?: string;
  // Nested objects from API
  apartment?: {
    id: string;
    number: string;
    floor?: number;
    building?: {
      id: string;
      name: string;
      address?: string;
    };
    owner?: {
      id: string;
      name: string;
      email?: string;
      phone?: string;
    };
  };

  constructor(data: IReceipt) {
    this.id = data.id;
    this.number = data.number;
    this.apartmentId = data.apartmentId;
    this.amount = data.amount;
    this.date = new Date(data.date);
    this.description = data.description;
    this.periodMonth = data.periodMonth;
    this.periodYear = data.periodYear;
    this.taxDetails = data.taxDetails;
    this.pdfPath = data.pdfPath;
    this.payerName = data.payerName;
    this.payerIdNumber = data.payerIdNumber;
    this.payerAddress = data.payerAddress;
    this.payerPhone = data.payerPhone;
    this.payerEmail = data.payerEmail;
    this.payerFromOwner = data.payerFromOwner;
    this.digitalSignature = data.digitalSignature;
    this.signaturePublicKey = data.signaturePublicKey;
    this.signatureAlgorithm = data.signatureAlgorithm;
    this.signatureTimestamp = data.signatureTimestamp ? new Date(data.signatureTimestamp) : undefined;
    this.paymentPeriods = data.paymentPeriods;
    this.paymentMonths = data.paymentMonths;
    this.paymentMethod = data.paymentMethod;
    this.paymentDate = data.paymentDate ? new Date(data.paymentDate) : undefined;
    this.paymentReference = data.paymentReference;
    this.items = data.items?.map(item => new ReceiptItemModel(item));
    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);
    // Display fields
    this.apartmentNumber = data.apartmentNumber;
    this.apartmentFloor = data.apartmentFloor;
    this.buildingName = data.buildingName;
    this.buildingAddress = data.buildingAddress;
    this.ownerName = data.ownerName;
    this.ownerEmail = data.ownerEmail;
    // Nested objects from API
    this.apartment = data.apartment;
  }
}

