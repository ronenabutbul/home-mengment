import axios from 'axios';
import { IProductService } from './product-service.interface';

const API_URL = '/api';

export class ProductServiceService {
  async getAll(): Promise<IProductService[]> {
    const response = await axios.get(`${API_URL}/ProductService`);
    return response.data;
  }

  async getById(id: string): Promise<IProductService> {
    const response = await axios.get(`${API_URL}/ProductService/${id}`);
    return response.data;
  }

  async create(data: Partial<IProductService>): Promise<IProductService> {
    const response = await axios.post(`${API_URL}/ProductService`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IProductService>): Promise<IProductService> {
    const response = await axios.put(`${API_URL}/ProductService/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/ProductService/${id}`);
  }
}

export const productServiceService = new ProductServiceService();




