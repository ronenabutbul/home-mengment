import { makeAutoObservable, runInAction } from 'mobx';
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
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const data = await customerService.getAll();
      runInAction(() => {
        this.customers = data.map(c => new CustomerModel(c));
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
    }
  }

  async createCustomer(data: Partial<ICustomer>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const customer = await customerService.create(data);
      runInAction(() => {
        // Add the new customer to the list
        this.customers.push(new CustomerModel(customer));
        this.isLoading = false;
      });
      // Reload all customers to ensure consistency
      await this.loadCustomers();
      return customer;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }

  async updateCustomer(id: string, data: Partial<ICustomer>) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      const customer = await customerService.update(id, data);
      runInAction(() => {
        const index = this.customers.findIndex(c => c.id === id);
        if (index !== -1) {
          this.customers[index] = new CustomerModel(customer);
        }
        this.isLoading = false;
      });
      return customer;
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }

  async deleteCustomer(id: string) {
    runInAction(() => {
      this.isLoading = true;
      this.error = null;
    });
    try {
      await customerService.delete(id);
      runInAction(() => {
        this.customers = this.customers.filter(c => c.id !== id);
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.message;
        this.isLoading = false;
      });
      throw error;
    }
  }
}

export const customerStore = new CustomerStore();




