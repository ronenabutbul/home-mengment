import { makeAutoObservable } from 'mobx';
import { customerService } from './customer.service';
import { CustomerModel, ICustomer } from './customer.model';

export class CustomerStore {
  customers: CustomerModel[] = [];
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadCustomers() {
    this.isLoading = true;
    this.error = null;
    try {
      const data = await customerService.getAll();
      this.customers = data.map(c => new CustomerModel(c));
    } catch (error: any) {
      this.error = error.message;
    } finally {
      this.isLoading = false;
    }
  }

  async createCustomer(data: Partial<ICustomer>) {
    this.isLoading = true;
    this.error = null;
    try {
      const customer = await customerService.create(data);
      this.customers.push(new CustomerModel(customer));
      return customer;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async updateCustomer(id: string, data: Partial<ICustomer>) {
    this.isLoading = true;
    this.error = null;
    try {
      const customer = await customerService.update(id, data);
      const index = this.customers.findIndex(c => c.id === id);
      if (index !== -1) {
        this.customers[index] = new CustomerModel(customer);
      }
      return customer;
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async deleteCustomer(id: string) {
    this.isLoading = true;
    this.error = null;
    try {
      await customerService.delete(id);
      this.customers = this.customers.filter(c => c.id !== id);
    } catch (error: any) {
      this.error = error.message;
      throw error;
    } finally {
      this.isLoading = false;
    }
  }
}

export const customerStore = new CustomerStore();



