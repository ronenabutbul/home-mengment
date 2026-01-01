interface DocumentItem {
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number;
  sku?: string;
}

interface FormValues {
  items?: DocumentItem[];
  vatRate?: number;
  discountPercent?: number;
  discountAmount?: number;
  useRounding?: boolean;
  rounding?: number;
}

export function calculateDocumentTotals(formValues: FormValues): {
  totalAmount: number;
  totalVat: number;
  amountAfterDiscount: number;
  vatAfterDiscount: number;
  invoiceTotal: number;
} {
  const items = formValues.items || [];
  const defaultVatRate = formValues.vatRate || 18;

  let totalAmount = 0;
  let totalVat = 0;

  items.forEach((item) => {
    const itemVatRate = item.vatRate || defaultVatRate;
    const itemAmount = item.quantity * item.unitPrice;
    const itemVat = itemAmount * (itemVatRate / 100);
    totalAmount += itemAmount;
    totalVat += itemVat;
  });

  let amountAfterDiscount = totalAmount;
  if (formValues.discountPercent && formValues.discountPercent > 0) {
    amountAfterDiscount = totalAmount * (1 - formValues.discountPercent / 100);
  } else if (formValues.discountAmount && formValues.discountAmount > 0) {
    amountAfterDiscount = totalAmount - formValues.discountAmount;
  }

  const vatAfterDiscount = amountAfterDiscount * (defaultVatRate / 100);
  let invoiceTotal = amountAfterDiscount + vatAfterDiscount;

  if (formValues.useRounding && formValues.rounding !== 0) {
    invoiceTotal = Math.round((invoiceTotal + (formValues.rounding || 0)) * 100) / 100;
  }

  return {
    totalAmount,
    totalVat,
    amountAfterDiscount,
    vatAfterDiscount,
    invoiceTotal,
  };
}

