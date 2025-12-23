import * as XLSX from 'xlsx';
import { Response } from 'express';
import {
  ApartmentsByMonthsReport,
  OverdueReport,
  SummaryReport,
  MissingPaymentsReport,
  OwnerReport,
  BuildingReport,
  CashflowReport
} from './reports.service';

export class ExcelExportService {
  /**
   * Export apartments by months report to Excel
   */
  exportApartmentsByMonths(data: ApartmentsByMonthsReport, res: Response, filename: string = 'apartments-by-months.xlsx') {
    const workbook = XLSX.utils.book_new();
    
    // Create data array for Excel
    const excelData: any[][] = [];
    
    // Header row: Building, Apartment, Monthly Fee, then months
    const headerRow = ['מבנה', 'דירה', 'דמי ועד חודשי'];
    data.months.forEach(m => {
      headerRow.push(`${m.monthName} ${m.year}`);
    });
    excelData.push(headerRow);
    
    // Data rows
    data.apartments.forEach(apt => {
      const row: any[] = [
        apt.buildingName,
        apt.apartmentNumber,
        apt.monthlyFee
      ];
      
      apt.months.forEach(m => {
        if (m.status === 'paid') {
          row.push('✓ שולם');
        } else if (m.status === 'unpaid') {
          row.push('✗ לא שולם');
        } else if (m.status === 'partial') {
          row.push('◐ חלקי');
        } else {
          row.push('-');
        }
      });
      
      excelData.push(row);
    });
    
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'דירות לפי חודשים');
    
    // Generate buffer and send
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  /**
   * Export overdue report to Excel
   */
  exportOverdue(data: OverdueReport, res: Response, filename: string = 'overdue-payments.xlsx') {
    const workbook = XLSX.utils.book_new();
    
    const excelData: any[][] = [
      ['מבנה', 'דירה', 'בעל דירה', 'חודש', 'שנה', 'סכום', 'ימים באיחור']
    ];
    
    data.items.forEach(item => {
      const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 
                         'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
      excelData.push([
        item.buildingName,
        item.apartmentNumber,
        item.ownerName || '-',
        monthNames[item.month - 1],
        item.year,
        item.amount,
        item.daysOverdue
      ]);
    });
    
    // Add total row
    excelData.push(['', '', '', '', '', `סה"כ: ${data.totalOverdue.toFixed(2)} ש"ח`, '']);
    
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'תשלומים שפג תוקפם');
    
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  /**
   * Export summary report to Excel
   */
  exportSummary(data: SummaryReport, res: Response, filename: string = 'summary-report.xlsx') {
    const workbook = XLSX.utils.book_new();
    
    const excelData: any[][] = [
      ['דוח סיכום'],
      ['תקופה:', `${data.period.startDate} - ${data.period.endDate}`],
      [''],
      ['סה"כ הכנסות:', `${data.totalIncome.toFixed(2)} ש"ח`],
      ['סה"כ הוצאות:', `${data.totalExpenses.toFixed(2)} ש"ח`],
      ['יתרה:', `${data.balance.toFixed(2)} ש"ח`],
      [''],
      ['מספר קבלות:', data.receiptCount],
      ['מספר הוצאות:', data.expenseCount]
    ];
    
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'סיכום');
    
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  /**
   * Export missing payments report to Excel
   */
  exportMissing(data: MissingPaymentsReport, res: Response, filename: string = 'missing-payments.xlsx') {
    const workbook = XLSX.utils.book_new();
    
    const excelData: any[][] = [
      ['מבנה', 'דירה', 'בעל דירה', 'דמי ועד חודשי', 'חודשים חסרים', 'סה"כ חוב']
    ];
    
    data.apartments.forEach(apt => {
      const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 
                         'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
      const missingMonthsStr = apt.missingMonths
        .map(m => `${monthNames[m.month - 1]} ${m.year}`)
        .join(', ');
      
      excelData.push([
        apt.buildingName,
        apt.apartmentNumber,
        apt.ownerName || '-',
        apt.monthlyFee,
        missingMonthsStr || '-',
        apt.totalMissing.toFixed(2)
      ]);
    });
    
    // Add total row
    excelData.push(['', '', '', '', `סה"כ:`, `${data.totalMissing.toFixed(2)} ש"ח`]);
    
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'תשלומים חסרים');
    
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  /**
   * Export owner report to Excel
   */
  exportOwner(data: OwnerReport, res: Response, filename: string = 'owner-report.xlsx') {
    const workbook = XLSX.utils.book_new();
    
    // Owner info sheet
    const ownerInfoData: any[][] = [
      ['דוח בעל דירה'],
      ['שם:', data.owner.name],
      ['ת.ז.:', data.owner.idNumber || '-'],
      ['טלפון:', data.owner.phone || '-'],
      ['אימייל:', data.owner.email || '-'],
      [''],
      ['סה"כ שולם:', `${data.totalPaid.toFixed(2)} ש"ח`],
      ['סה"כ חוב:', `${data.totalMissing.toFixed(2)} ש"ח`]
    ];
    
    const ownerInfoSheet = XLSX.utils.aoa_to_sheet(ownerInfoData);
    XLSX.utils.book_append_sheet(workbook, ownerInfoSheet, 'פרטי בעל דירה');
    
    // Payments sheet
    const paymentsData: any[][] = [
      ['מבנה', 'דירה', 'חודש', 'שנה', 'סטטוס', 'סכום', 'תאריך תשלום']
    ];
    
    const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 
                       'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
    
    data.apartments.forEach(apt => {
      apt.payments.forEach(payment => {
        let statusText = '';
        if (payment.status === 'paid') {
          statusText = 'שולם';
        } else if (payment.status === 'unpaid') {
          statusText = 'לא שולם';
        } else {
          statusText = 'חלקי';
        }
        
        paymentsData.push([
          apt.buildingName,
          apt.apartmentNumber,
          monthNames[payment.month - 1],
          payment.year,
          statusText,
          payment.amount.toFixed(2),
          payment.paidAt ? new Date(payment.paidAt).toLocaleDateString('he-IL') : '-'
        ]);
      });
    });
    
    const paymentsSheet = XLSX.utils.aoa_to_sheet(paymentsData);
    XLSX.utils.book_append_sheet(workbook, paymentsSheet, 'תשלומים');
    
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  /**
   * Export building report to Excel
   */
  exportBuilding(data: BuildingReport, res: Response, filename: string = 'building-report.xlsx') {
    const workbook = XLSX.utils.book_new();
    
    const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 
                       'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
    
    const excelData: any[][] = [];
    
    // Add header with month/year
    if (data.month && data.year) {
      excelData.push([`דוח מבנים - ${monthNames[data.month - 1]} ${data.year}`]);
      excelData.push([]);
    }
    
    excelData.push(['מבנה', 'כתובת', 'מספר דירות', 'סה"כ הכנסות', 'סה"כ צפוי', 'אחוז תשלום', 'חוב']);
    
    data.buildings.forEach(bld => {
      excelData.push([
        bld.buildingName,
        bld.address || '-',
        bld.apartmentCount,
        bld.totalIncome.toFixed(2),
        bld.totalExpected.toFixed(2),
        `${bld.paymentPercentage.toFixed(2)}%`,
        bld.totalMissing.toFixed(2)
      ]);
    });
    
    // Add totals
    excelData.push([
      'סה"כ',
      '',
      '',
      data.totalIncome.toFixed(2),
      data.totalExpected.toFixed(2),
      `${data.overallPaymentPercentage.toFixed(2)}%`,
      ''
    ]);
    
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'דוח מבנים');
    
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  /**
   * Export cashflow report to Excel
   */
  exportCashflow(data: CashflowReport, res: Response, filename: string = 'cashflow-report.xlsx') {
    const workbook = XLSX.utils.book_new();
    
    const excelData: any[][] = [
      ['תאריך', 'הכנסות', 'הוצאות', 'יתרה יומית', 'יתרה מצטברת']
    ];
    
    data.items.forEach(item => {
      excelData.push([
        new Date(item.date).toLocaleDateString('he-IL'),
        item.income.toFixed(2),
        item.expenses.toFixed(2),
        item.balance.toFixed(2),
        item.cumulativeBalance.toFixed(2)
      ]);
    });
    
    // Add totals
    excelData.push([
      'סה"כ',
      data.totalIncome.toFixed(2),
      data.totalExpenses.toFixed(2),
      (data.totalIncome - data.totalExpenses).toFixed(2),
      data.finalBalance.toFixed(2)
    ]);
    
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'תזרים מזומנים');
    
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }
}

export const excelExportService = new ExcelExportService();

