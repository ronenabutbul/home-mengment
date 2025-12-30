export interface IReceiptItem {
  id: string;
  receiptId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  sku?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IReceipt {
  id: string;
  number: number;
  apartmentId?: string;
  customerId?: string;
  committeeId?: string;
  seriesId?: string;
  documentType?: string;
  amount: number;
  date: Date;
  description?: string;
  periodMonth?: number;
  periodYear?: number;
  taxDetails?: any;
  pdfPath?: string;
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
  paymentMonths?: Array<{ month: number; year: number }>; // Months paid from apartment_monthly_payments
  paymentMethod?: string;
  paymentDate?: Date;
  paymentReference?: string;
  items?: IReceiptItem[];
  createdAt: Date;
  updatedAt: Date;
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
}

