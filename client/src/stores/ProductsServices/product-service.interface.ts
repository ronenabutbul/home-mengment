export interface IProductService {
  id: string;
  businessId: string;
  name: string;
  description?: string;
  type: 'product' | 'service';
  sku?: string;
  unitPrice: number;
  vatRate: number;
  unit: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}


