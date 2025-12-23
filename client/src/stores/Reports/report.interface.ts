export interface IApartmentsByMonthsReport {
  apartments: Array<{
    apartmentId: string;
    apartmentNumber: string;
    buildingName: string;
    monthlyFee: number;
    months: Array<{
      month: number;
      year: number;
      status: 'paid' | 'unpaid' | 'partial' | 'not_applicable';
      amount: number;
    }>;
  }>;
  months: Array<{ month: number; year: number; monthName: string }>;
}

export interface IOverdueReport {
  items: Array<{
    apartmentId: string;
    apartmentNumber: string;
    buildingName: string;
    ownerName?: string;
    month: number;
    year: number;
    amount: number;
    daysOverdue: number;
  }>;
  totalOverdue: number;
}

export interface ISummaryReport {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  receiptCount: number;
  expenseCount: number;
  period: {
    startDate: string;
    endDate: string;
  };
}

export interface IMissingPaymentsReport {
  apartments: Array<{
    apartmentId: string;
    apartmentNumber: string;
    buildingName: string;
    ownerName?: string;
    monthlyFee: number;
    missingMonths: Array<{
      month: number;
      year: number;
      amount: number;
    }>;
    totalMissing: number;
  }>;
  totalMissing: number;
}

export interface IOwnerReport {
  owner: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    idNumber?: string;
  };
  apartments: Array<{
    apartmentId: string;
    apartmentNumber: string;
    buildingName: string;
    monthlyFee: number;
    payments: Array<{
      month: number;
      year: number;
      status: 'paid' | 'unpaid' | 'partial';
      amount: number;
      paidAt?: string;
    }>;
    totalPaid: number;
    totalMissing: number;
  }>;
  totalPaid: number;
  totalMissing: number;
}

export interface IBuildingReport {
  buildings: Array<{
    buildingId: string;
    buildingName: string;
    address?: string;
    apartmentCount: number;
    totalIncome: number;
    totalExpected: number;
    paymentPercentage: number;
    totalMissing: number;
  }>;
  totalIncome: number;
  totalExpected: number;
  overallPaymentPercentage: number;
  month: number;
  year: number;
}

export interface ICashflowReport {
  items: Array<{
    date: string;
    income: number;
    expenses: number;
    balance: number;
    cumulativeBalance: number;
  }>;
  totalIncome: number;
  totalExpenses: number;
  finalBalance: number;
}

