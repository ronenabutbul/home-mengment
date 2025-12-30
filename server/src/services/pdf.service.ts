import { join } from 'path';
import { mkdir } from 'fs/promises';
import { Receipt } from '../entities/Receipt';
import { pool } from '../remult.config';
import puppeteer from 'puppeteer';
import { fileStorageService } from './file-storage.service';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './server/uploads';

export class PDFService {
  async generateReceiptPDF(receipt: Receipt, isCopy: boolean = false): Promise<string> {
    // Get committee ID
    let committeeId: string | null = receipt.committeeId || null;
    let apartment = null;
    let building = null;
    let committee = null;

    // If no committeeId, try to get from apartment
    if (!committeeId && receipt.apartmentId) {
      const apartmentResult = await pool.query(
        'SELECT * FROM apartments WHERE id = $1',
        [receipt.apartmentId]
      );
      if (apartmentResult.rows.length === 0) throw new Error('Apartment not found');
      apartment = apartmentResult.rows[0];

      if (apartment.building_id) {
        const buildingResult = await pool.query(
          'SELECT * FROM buildings WHERE id = $1',
          [apartment.building_id]
        );
        if (buildingResult.rows.length > 0) {
          building = buildingResult.rows[0];
          committeeId = building.committee_id;
        }
      }
    } else if (committeeId) {
      // Get committee directly
      const committeeResult = await pool.query(
        'SELECT * FROM committees WHERE id = $1',
        [committeeId]
      );
      if (committeeResult.rows.length > 0) {
        committee = committeeResult.rows[0];
      }
    }

    if (!committeeId) {
      throw new Error('Committee ID not found for receipt');
    }

    // Ensure committee directories exist
    await fileStorageService.ensureCommitteeDirectories(committeeId);

    // Get committee if not already loaded
    if (!committee) {
      const committeeResult = await pool.query(
        'SELECT * FROM committees WHERE id = $1',
        [committeeId]
      );
      if (committeeResult.rows.length > 0) {
        committee = committeeResult.rows[0];
      }
    }

    // Load apartment if needed (for building committees)
    if (!apartment && receipt.apartmentId) {
      const apartmentResult = await pool.query(
        'SELECT * FROM apartments WHERE id = $1',
        [receipt.apartmentId]
      );
      if (apartmentResult.rows.length > 0) {
        apartment = apartmentResult.rows[0];
      }
    }
    
    // Load receipt items
    let receiptItems: any[] = [];
    if (receipt.id) {
      const itemsResult = await pool.query(
        'SELECT * FROM receipt_items WHERE receipt_id = $1 ORDER BY created_at',
        [receipt.id]
      );
      receiptItems = itemsResult.rows.map((row: any) => ({
        id: row.id,
        description: row.description,
        quantity: parseFloat(row.quantity),
        unitPrice: parseFloat(row.unit_price),
        totalAmount: parseFloat(row.total_amount),
        sku: row.sku || null
      }));
    }

    let owner = null;
    if (apartment?.owner_id) {
      const ownerResult = await pool.query(
        'SELECT * FROM owners WHERE id = $1',
        [apartment.owner_id]
      );
      if (ownerResult.rows.length > 0) {
        owner = ownerResult.rows[0];
      }
    }

    // Get customer if exists (for dealers)
    let customer = null;
    if (receipt.customerId) {
      const customerResult = await pool.query(
        'SELECT * FROM customers WHERE id = $1',
        [receipt.customerId]
      );
      if (customerResult.rows.length > 0) {
        customer = customerResult.rows[0];
      }
    }

    // Generate filename and path using FileStorageService
    const fileName = fileStorageService.generateReceiptFilename(receipt.number, isCopy);
    const filePath = fileStorageService.getReceiptPath(committeeId, fileName);

    // Format date
    const dateStr = receipt.date instanceof Date 
      ? receipt.date.toLocaleDateString('he-IL')
      : new Date(receipt.date).toLocaleDateString('he-IL');

    // Payment periods
    let paymentPeriodsText = '';
    if (receipt.paymentPeriods && receipt.paymentPeriods.length > 0) {
      const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 
                         'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
      paymentPeriodsText = receipt.paymentPeriods
        .map((period: { month: number; year: number }) => 
          `${monthNames[period.month - 1]} ${period.year}`)
        .join(', ');
    } else if (receipt.periodMonth && receipt.periodYear) {
      const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 
                         'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
      paymentPeriodsText = `${monthNames[receipt.periodMonth - 1]} ${receipt.periodYear}`;
    }

    // Escape HTML and ensure UTF-8 encoding
    const escapeHtml = (text: any): string => {
      if (!text) return '';
      let str = String(text);
      // Ensure UTF-8 encoding
      try {
        // If it's already a string, make sure it's properly encoded
        str = Buffer.from(str, 'utf8').toString('utf8');
      } catch (e) {
        // If encoding fails, use the string as-is
        console.warn('[PDF] Encoding warning for text:', str.substring(0, 50));
      }
      // Escape HTML special characters
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    };

    // Generate SVG digital signature seal (smaller size)
    const generateDigitalSignatureSeal = (): string => {
      return '<svg width="80" height="80" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" style="display: block; margin: 0 auto;">' +
        '<circle cx="60" cy="60" r="55" fill="none" stroke="#4CAF50" stroke-width="3"/>' +
        '<circle cx="60" cy="60" r="45" fill="none" stroke="#4CAF50" stroke-width="1.5" opacity="0.5"/>' +
        '<path d="M35 60 L52 77 L85 40" stroke="#4CAF50" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<text x="60" y="100" text-anchor="middle" font-size="8" fill="#4CAF50" font-weight="600" font-family="Assistant, Arial Hebrew, David, sans-serif">חתום דיגיטלית</text>' +
        '</svg>';
    };
    
    // Debug: Log some data to see encoding
    console.log('[PDF] ===== Starting PDF Generation =====');
    console.log('[PDF] Receipt data sample:', {
      number: receipt.number,
      payerName: receipt.payerName?.substring(0, 20),
      committeeName: committee?.name?.substring(0, 20),
      ownerName: owner?.name?.substring(0, 20),
      buildingName: building?.name?.substring(0, 20),
      apartmentNumber: apartment.number
    });
    console.log('[PDF] Raw data from DB (first 50 chars):', {
      committeeNameRaw: committee?.name?.substring(0, 50),
      ownerNameRaw: owner?.name?.substring(0, 50),
      buildingNameRaw: building?.name?.substring(0, 50)
    });

    // Calculate totals
    const totalItemsAmount = receiptItems.reduce((sum, item) => sum + item.totalAmount, 0);
    const discount = 0; // Can be added later if needed
    const totalAfterDiscount = totalItemsAmount - discount;
    const finalTotal = receipt.amount;

    // Format payment date
    const paymentDateStr = receipt.paymentDate 
      ? (receipt.paymentDate instanceof Date 
          ? receipt.paymentDate.toLocaleDateString('he-IL')
          : new Date(receipt.paymentDate).toLocaleDateString('he-IL'))
      : '';

    // Generate HTML content
    const htmlContent = `
<!DOCTYPE html>
<html dir="rtl" lang="he">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>קבלה ${receipt.number}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Assistant:wght@400;600;700&display=swap');
    
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Assistant', 'Arial Hebrew', 'David', sans-serif;
      direction: rtl;
      text-align: right;
      padding: 30px;
      font-size: 11px;
      line-height: 1.4;
      color: #000;
      background: #fff;
    }
    
    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 15px;
      border-bottom: 1px solid #333;
      padding-bottom: 10px;
    }
    
    .source-badge {
      font-size: 14px;
      font-weight: 700;
      color: #333;
      margin-bottom: 5px;
    }
    
    .digital-signed {
      font-size: 10px;
      color: #666;
      margin-bottom: 5px;
    }
    
    .receipt-date {
      font-size: 11px;
      color: #333;
    }
    
    .header-main {
      text-align: center;
      margin: 10px 0 15px 0;
      padding: 8px 0;
    }
    
    .header-main h1 {
      font-size: 22px;
      font-weight: 700;
      margin: 0;
      color: #000;
      line-height: 1.2;
    }
    
    .three-column-layout {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin: 15px 0;
      gap: 15px;
    }
    
    .three-column-layout .left-column,
    .three-column-layout .right-column {
      flex: 1;
      min-width: 0;
    }
    
    .three-column-layout .center-column {
      flex: 0 0 auto;
      text-align: center;
      padding: 0 10px;
    }
    
    .info-block {
      font-size: 10px;
      line-height: 1.5;
    }
    
    .info-block-title {
      font-size: 11px;
      font-weight: 700;
      margin-bottom: 5px;
      color: #000;
    }
    
    .info-block-content {
      font-size: 10px;
      color: #333;
      line-height: 1.4;
    }
    
    .info-block-content div {
      margin-bottom: 2px;
    }
    
    
    .items-section {
      margin: 15px 0;
    }
    
    .items-title {
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 8px;
      color: #000;
    }
    
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      font-size: 10px;
    }
    
    .items-table th {
      background-color: #f5f5f5;
      padding: 6px 5px;
      text-align: right;
      border: 1px solid #ddd;
      font-weight: 600;
      font-size: 10px;
    }
    
    .items-table th.center {
      text-align: center;
    }
    
    .items-table th.left {
      text-align: left;
    }
    
    .items-table td {
      padding: 5px;
      border: 1px solid #ddd;
      text-align: right;
    }
    
    .items-table td.center {
      text-align: center;
    }
    
    .items-table td.left {
      text-align: left;
    }
    
    .items-table tbody tr:nth-child(even) {
      background-color: #fafafa;
    }
    
    .summary-section {
      margin: 12px 0;
      padding: 10px;
      background-color: #f9f9f9;
      border: 1px solid #ddd;
    }
    
    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 3px 0;
      font-size: 11px;
    }
    
    .summary-row.total {
      font-weight: 700;
      font-size: 12px;
      padding-top: 6px;
      margin-top: 6px;
      border-top: 1px solid #333;
    }
    
    .payment-section {
      margin: 15px 0;
    }
    
    .payment-title {
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 8px;
      color: #000;
    }
    
    .payment-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      font-size: 10px;
    }
    
    .payment-table th {
      background-color: #f5f5f5;
      padding: 6px 5px;
      text-align: right;
      border: 1px solid #ddd;
      font-weight: 600;
      font-size: 10px;
    }
    
    .payment-table th.center {
      text-align: center;
    }
    
    .payment-table th.left {
      text-align: left;
    }
    
    .payment-table td {
      padding: 5px;
      border: 1px solid #ddd;
      text-align: right;
    }
    
    .payment-table td.center {
      text-align: center;
    }
    
    .payment-table td.left {
      text-align: left;
    }
    
    .signature-section {
      margin-top: 20px;
      padding: 12px;
      background-color: #f9f9f9;
      border: 1px solid #ddd;
      border-radius: 3px;
      text-align: center;
    }
    
    .signature-title {
      font-size: 11px;
      font-weight: 600;
      margin-bottom: 8px;
      color: #333;
    }
    
    .signature-seal {
      display: inline-block;
      margin: 5px 0;
    }
    
    .signature-note {
      font-size: 9px;
      color: #666;
      margin-top: 5px;
      font-style: italic;
    }
    
    .footer {
      text-align: center;
      margin-top: 15px;
      padding-top: 10px;
      border-top: 1px solid #ddd;
      font-size: 11px;
      color: #666;
    }
    
    .note {
      text-align: center;
      font-size: 10px;
      color: #666;
      margin: 15px 0;
      font-style: italic;
    }
  </style>
</head>
<body>
  <!-- Header Top: Source/Copy badge and date -->
  <div class="header-top">
    <div>
      <div class="source-badge">[${isCopy ? 'העתק' : 'מקור'}]</div>
      <div class="digital-signed">מסמך ממוחשב, חתום דיגיטלית</div>
      <div class="receipt-date">תאריך: ${escapeHtml(dateStr)}</div>
    </div>
    <div style="text-align: left;">
      <div style="font-size: 10px; color: #666;">עמוד 1/1</div>
    </div>
  </div>
  
  <!-- Three Column Layout: Committee (Left), Title (Center), Owner (Right) -->
  <div class="three-column-layout">
    <!-- Left Column: Committee Details -->
    <div class="left-column">
      ${committee ? `
      <div class="info-block">
        <div class="info-block-title">${escapeHtml(committee.name)}</div>
        <div class="info-block-content">
          ${committee.tax_id ? `<div>עוסק מורשה/ח.פ.: ${escapeHtml(committee.tax_id)}</div>` : ''}
          ${committee.address ? `<div>${escapeHtml(committee.address)}</div>` : ''}
          ${committee.contactPhone ? `<div>טלפון: ${escapeHtml(committee.contactPhone)}</div>` : ''}
          ${committee.contactEmail ? `<div>אימייל: ${escapeHtml(committee.contactEmail)}</div>` : ''}
        </div>
      </div>
      ` : ''}
    </div>
    
    <!-- Center Column: Receipt Title -->
    <div class="center-column">
      <div class="header-main">
        <h1>קבלה מספר ${receipt.number}</h1>
      </div>
    </div>
    
    <!-- Right Column: Owner/Payer Details -->
    <div class="right-column">
      ${(receipt.payerName || owner) ? `
      <div class="info-block">
        <div class="info-block-title">${receipt.payerName ? 'פרטי המשלם' : 'פרטי בעל הדירה'}</div>
        <div class="info-block-content">
          ${receipt.payerName ? `
            <div><strong>${escapeHtml(receipt.payerName)}</strong></div>
            ${receipt.payerIdNumber ? `<div>ת.ז.: ${escapeHtml(receipt.payerIdNumber)}</div>` : ''}
            ${receipt.payerAddress ? `<div>${escapeHtml(receipt.payerAddress)}</div>` : ''}
            ${receipt.payerPhone ? `<div>טלפון: ${escapeHtml(receipt.payerPhone)}</div>` : ''}
            ${receipt.payerEmail ? `<div>אימייל: ${escapeHtml(receipt.payerEmail)}</div>` : ''}
          ` : owner ? `
            <div><strong>${escapeHtml(owner.name)}</strong></div>
            ${owner.id_number ? `<div>ת.ז.: ${escapeHtml(owner.id_number)}</div>` : ''}
            ${owner.phone ? `<div>טלפון: ${escapeHtml(owner.phone)}</div>` : ''}
            ${owner.email ? `<div>אימייל: ${escapeHtml(owner.email)}</div>` : ''}
          ` : ''}
        </div>
      </div>
      ` : ''}
    </div>
  </div>
  
  <!-- Apartment Details (if exists, below the three columns) -->
  ${building ? `
  <div style="text-align: right; margin-bottom: 10px; font-size: 10px; line-height: 1.4;">
    <span style="font-weight: 600;">פרטי הדירה:</span>
    <span>מבנה: ${escapeHtml(building.name)}</span>
    ${building.address ? `, <span>כתובת: ${escapeHtml(building.address)}</span>` : ''}
    <span>, דירה: ${escapeHtml(apartment.number)}</span>
    ${apartment.floor ? `, <span>קומה: ${escapeHtml(String(apartment.floor))}</span>` : ''}
  </div>
  ` : ''}
  
  ${paymentPeriodsText ? `
  <div style="margin: 10px 0; padding: 8px; background-color: #f0f0f0; border-right: 2px solid #333; text-align: right; font-size: 10px;">
    <span style="font-weight: 600;">חודשי תשלום:</span> ${escapeHtml(paymentPeriodsText)}
  </div>
  ` : ''}
  
  <!-- Items Table -->
  ${receiptItems.length > 0 ? `
  <div class="items-section">
    <div class="items-title">פריטים:</div>
    <table class="items-table">
      <thead>
        <tr>
          <th class="left" style="width: 15%;">מק"ט</th>
          <th style="width: 40%;">פירוט</th>
          <th class="center" style="width: 10%;">כמות</th>
          <th class="left" style="width: 15%;">מחיר</th>
          <th class="left" style="width: 20%;">סכום</th>
        </tr>
      </thead>
      <tbody>
        ${receiptItems.map((item: any) => `
          <tr>
            <td class="left">${item.sku ? escapeHtml(item.sku) : '-'}</td>
            <td>${escapeHtml(item.description)}</td>
            <td class="center">${item.quantity}</td>
            <td class="left">${item.unitPrice.toFixed(2)} ש"ח</td>
            <td class="left">${item.totalAmount.toFixed(2)} ש"ח</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    
    <!-- Summary Section -->
    <div class="summary-section">
      <div class="summary-row">
        <span>סה"כ פריטים:</span>
        <span>${totalItemsAmount.toFixed(2)} ש"ח</span>
      </div>
      ${discount > 0 ? `
      <div class="summary-row">
        <span>הנחה:</span>
        <span>-${discount.toFixed(2)} ש"ח</span>
      </div>
      <div class="summary-row">
        <span>לאחר הנחה:</span>
        <span>${totalAfterDiscount.toFixed(2)} ש"ח</span>
      </div>
      ` : ''}
      <div class="summary-row">
        <span>סה"כ לפני מע"מ:</span>
        <span>${totalAfterDiscount.toFixed(2)} ש"ח</span>
      </div>
      <div class="summary-row total">
        <span>סה"כ לתשלום:</span>
        <span>${finalTotal.toFixed(2)} ש"ח</span>
      </div>
    </div>
  </div>
  ` : `
  <div class="summary-section">
    <div class="summary-row total">
      <span>סה"כ לתשלום:</span>
      <span>${finalTotal.toFixed(2)} ש"ח</span>
    </div>
  </div>
  `}
  
  <div class="note" style="margin: 8px 0;">קבלה - לא חשבונית מס</div>
  
  <!-- Payment Details Table -->
  ${receipt.paymentMethod || receipt.paymentDate || receipt.paymentReference ? `
  <div class="payment-section">
    <div class="payment-title">פרטי תשלום:</div>
    <table class="payment-table">
      <thead>
        <tr>
          <th style="width: 20%;">תאריך</th>
          <th style="width: 25%;">אמצעי תשלום</th>
          <th class="left" style="width: 20%;">סכום</th>
          <th style="width: 35%;">פירוט</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${paymentDateStr || dateStr}</td>
          <td>${receipt.paymentMethod ? escapeHtml(receipt.paymentMethod) : '-'}</td>
          <td class="left">${finalTotal.toFixed(2)} ש"ח</td>
          <td>${receipt.paymentReference ? escapeHtml(receipt.paymentReference) : '-'}</td>
        </tr>
      </tbody>
    </table>
  </div>
  ` : ''}
  
  ${receipt.description ? `
  <div style="margin: 10px 0; padding: 8px; background-color: #f9f9f9; border: 1px solid #ddd; font-size: 10px;">
    <div style="font-weight: 600; margin-bottom: 3px;">הערות:</div>
    <div>${escapeHtml(receipt.description)}</div>
  </div>
  ` : ''}
  
  ${receipt.digitalSignature ? `
  <div class="signature-section">
    <div class="signature-title">חתימה דיגיטלית</div>
    <div class="signature-seal">
      ${generateDigitalSignatureSeal()}
    </div>
    <div class="signature-note">המסמך חתום דיגיטלית ומאומת</div>
    <!-- Hidden data attribute for verification (not displayed but accessible) -->
    <div style="display: none;" data-signature="${escapeHtml(receipt.digitalSignature)}" data-algorithm="${receipt.signatureAlgorithm || ''}" data-timestamp="${receipt.signatureTimestamp ? new Date(receipt.signatureTimestamp).toISOString() : ''}"></div>
  </div>
  ` : ''}
  
  <div class="footer">
    תודה על התשלום
  </div>
</body>
</html>
    `;

    // Generate PDF using Puppeteer
    let browser;
    try {
      console.log('[PDF] Launching browser...');
      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      
      const page = await browser.newPage();
      
      console.log('[PDF] Setting content...');
      // Set content with explicit UTF-8 encoding
      await page.setContent(htmlContent, {
        waitUntil: 'networkidle0'
      });
      
      // Wait a bit for fonts to load and ensure Hebrew text is rendered
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Verify Hebrew text is visible
      const bodyText = await page.evaluate(() => document.body.innerText);
      console.log('[PDF] Body text sample (first 100 chars):', bodyText.substring(0, 100));
      
      console.log('[PDF] Generating PDF...');
      
      // Prepare metadata with digital signature information
      const pdfMetadata = {
        title: `קבלה ${receipt.number}`,
        author: committee?.name || 'ועד בית',
        subject: 'קבלה',
        keywords: 'קבלה, דמי ועד, ועד בית',
        creator: 'Home Management System',
        producer: 'Home Management System - Digital Receipt'
      };
      
      await page.pdf({
        path: filePath,
        format: 'A4',
        margin: {
          top: '50px',
          right: '50px',
          bottom: '50px',
          left: '50px'
        },
        printBackground: true,
        displayHeaderFooter: false
      });
      
      // Note: The digital signature code is stored in hidden HTML data attributes
      // in the PDF content itself, accessible for verification purposes
      
      console.log('[PDF] ✓ PDF created successfully:', filePath);
      
      await browser.close();
      return filePath;
    } catch (error: any) {
      console.error('[PDF] ✗ Error creating PDF:', error);
      if (browser) {
        await browser.close();
      }
      throw error;
    }
  }
}

export const pdfService = new PDFService();
