import axios from 'axios';
import { IExpense } from './expense.interface';

const API_URL = '/api';

export class ExpenseService {

  async getAll(committeeId?: string): Promise<IExpense[]> {
    const response = await axios.get(`${API_URL}/Expenses`, {
      params: committeeId ? { committeeId } : {}
    });
    return response.data;
  }

  async getById(id: string): Promise<IExpense> {
    const response = await axios.get(`${API_URL}/Expenses/${id}`);
    return response.data;
  }

  async create(data: Partial<IExpense>): Promise<IExpense> {
    const response = await axios.post(`${API_URL}/Expenses`, data);
    return response.data;
  }

  async update(id: string, data: Partial<IExpense>): Promise<IExpense> {
    const response = await axios.put(`${API_URL}/Expenses/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_URL}/Expenses/${id}`);
  }
}

export const expenseService = new ExpenseService();

