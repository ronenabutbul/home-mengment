import { makeAutoObservable } from 'mobx';
import { ExpenseModel } from './expense.model';
import { expenseService } from './expense.service';
import { IExpense } from './expense.interface';

export class ExpenseStore {
  expenses: ExpenseModel[] = [];
  currentExpense: ExpenseModel | null = null;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async loadExpenses(committeeId?: string) {
    this.isLoading = true;
    this.error = null;
    try {
      const expenses = await expenseService.getAll(committeeId);
      this.expenses = expenses.map(e => new ExpenseModel(e));
    } catch (error: any) {
      this.error = error.message || 'Failed to load expenses';
    } finally {
      this.isLoading = false;
    }
  }

  async loadExpense(id: string) {
    this.isLoading = true;
    this.error = null;
    try {
      const expense = await expenseService.getById(id);
      this.currentExpense = new ExpenseModel(expense);
    } catch (error: any) {
      this.error = error.message || 'Failed to load expense';
    } finally {
      this.isLoading = false;
    }
  }

  async createExpense(data: Partial<IExpense>) {
    this.isLoading = true;
    this.error = null;
    try {
      const expense = await expenseService.create(data);
      this.expenses.push(new ExpenseModel(expense));
      return expense;
    } catch (error: any) {
      this.error = error.message || 'Failed to create expense';
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async updateExpense(id: string, data: Partial<IExpense>) {
    this.isLoading = true;
    this.error = null;
    try {
      const expense = await expenseService.update(id, data);
      const index = this.expenses.findIndex(e => e.id === id);
      if (index !== -1) {
        this.expenses[index] = new ExpenseModel(expense);
      }
      if (this.currentExpense?.id === id) {
        this.currentExpense = new ExpenseModel(expense);
      }
      return expense;
    } catch (error: any) {
      this.error = error.message || 'Failed to update expense';
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  async deleteExpense(id: string) {
    this.isLoading = true;
    this.error = null;
    try {
      await expenseService.delete(id);
      this.expenses = this.expenses.filter(e => e.id !== id);
      if (this.currentExpense?.id === id) {
        this.currentExpense = null;
      }
    } catch (error: any) {
      this.error = error.message || 'Failed to delete expense';
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  clearError() {
    this.error = null;
  }
}

export const expenseStore = new ExpenseStore();











