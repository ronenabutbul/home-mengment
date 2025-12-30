import { IProductService } from './product-service.interface';

export class ProductServiceModel implements IProductService {
  id: string = '';
  businessId: string = '';
  name: string = '';
  description?: string;
  type: 'product' | 'service' = 'service';
  sku?: string;
  unitPrice: number = 0;
  vatRate: number = 18.00;
  unit: string = 'unit';
  isActive: boolean = true;
  createdAt: Date = new Date();
  updatedAt: Date = new Date();

  constructor(data?: Partial<IProductService>) {
    if (data) {
      Object.assign(this, data);
      if (data.createdAt) this.createdAt = new Date(data.createdAt);
      if (data.updatedAt) this.updatedAt = new Date(data.updatedAt);
    }
  }
}

