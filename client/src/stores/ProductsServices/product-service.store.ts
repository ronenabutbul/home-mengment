import { makeAutoObservable } from 'mobx';
import { productServiceService } from './product-service.service';
import { ProductServiceModel, IProductService } from './product-service.model';

export class ProductServiceStore {
  productsServices: ProductServiceModel[] = [];
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadProductsServices() {
    this.isLoading = true;
    this.error = null;
    try {
      const data = await productServiceService.getAll();
      this.productsServices = data.map(p => new ProductServiceModel(p));
    } catch (error: any) {
      this.error = error.message;
    } finally {
      this.isLoading = false;
    }
  }

  async createProductService(data: Partial<IProductService>) {
    this.isLoading = true;
    this.error = null;
    try {
      const productService = await productServiceService.create(data);
      this.productsServices.push(new ProductServiceModel(productService));
      return productService;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async updateProductService(id: string, data: Partial<IProductService>) {
    this.isLoading = true;
    this.error = null;
    try {
      const productService = await productServiceService.update(id, data);
      const index = this.productsServices.findIndex(p => p.id === id);
      if (index !== -1) {
        this.productsServices[index] = new ProductServiceModel(productService);
      }
      return productService;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async deleteProductService(id: string) {
    this.isLoading = true;
    this.error = null;
    try {
      await productServiceService.delete(id);
      this.productsServices = this.productsServices.filter(p => p.id !== id);
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }
}

export const productServiceStore = new ProductServiceStore();




