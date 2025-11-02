
import { Invoice, Settings } from '../types';

declare const jspdf: any;

export const generateInvoicePDF = (invoice: Invoice, settings: Settings): void => {
  const { jsPDF } = jspdf;
  const doc = new jsPDF();
  const pageHeight = doc.internal.pageSize.height;
  let y = 20;

  // --- Header ---
  if (settings.logo) {
    try {
        const imgType = settings.logo.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
        doc.addImage(settings.logo, imgType, 15, y - 10, 40, 20);
    } catch (e) {
        console.error("Error adding logo to PDF:", e);
    }
  }

  doc.setFontSize(20);
  doc.setFont(undefined, 'bold');
  doc.text('INVOICE', 195, y, { align: 'right' });
  doc.setFont(undefined, 'normal');
  y += 10;
  
  doc.setFontSize(10);
  doc.text(`# ${invoice.invoiceNumber}`, 195, y, { align: 'right' });
  y += 20;


  // --- Seller & Client Details ---
  const sellerX = 15;
  const clientX = 110;
  
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('From:', sellerX, y);
  doc.text('Bill To:', clientX, y);
  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  y += 6;

  const sellerLines = [invoice.seller.name, ...invoice.seller.address.split('\n'), invoice.seller.contact];
  const clientLines = [invoice.client.name, ...invoice.client.address.split('\n'), invoice.client.contact];

  sellerLines.forEach((line, index) => doc.text(line, sellerX, y + (index * 5)));
  clientLines.forEach((line, index) => doc.text(line, clientX, y + (index * 5)));

  const maxLines = Math.max(sellerLines.length, clientLines.length);
  y += (maxLines * 5) + 10;


  // --- Dates ---
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Issue Date:', sellerX, y);
  doc.text('Due Date:', clientX, y);
  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  doc.text(invoice.issueDate, sellerX + 25, y);
  doc.text(invoice.dueDate, clientX + 25, y);
  y += 15;


  // --- Line Items Table ---
  const currencySymbol = settings.currency.symbol;
  const tableHead = [['Description', 'Quantity', 'Unit Price', 'Amount']];
  const tableBody = invoice.items.map(item => [
    item.description,
    item.quantity,
    `${currencySymbol}${item.unitPrice.toFixed(2)}`,
    `${currencySymbol}${(item.quantity * item.unitPrice).toFixed(2)}`
  ]);

  doc.autoTable({
    startY: y,
    head: tableHead,
    body: tableBody,
    theme: 'striped',
    headStyles: { fillColor: settings.accentColor },
    didDrawPage: (data: any) => {
        y = data.cursor.y;
    }
  });
  
  // y is updated by the hook above

  // --- Totals Section ---
  const totalsX = 140;
  const valueX = 195;

  const subtotal = invoice.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const taxAmount = (subtotal * invoice.taxRate) / 100;
  const discountAmount = invoice.discount.type === 'percentage' 
    ? (subtotal * invoice.discount.value) / 100
    : invoice.discount.value;
  const total = subtotal + taxAmount - discountAmount;
  
  doc.setFontSize(10);
  let totalsY = y + 10;
  
  const drawTotalLine = (label: string, value: string) => {
    doc.setFont(undefined, 'normal');
    doc.text(label, totalsX, totalsY);
    doc.text(value, valueX, totalsY, { align: 'right' });
    totalsY += 7;
  }

  drawTotalLine('Subtotal:', `${currencySymbol}${subtotal.toFixed(2)}`);
  if (invoice.taxRate > 0) {
    drawTotalLine(`Tax (${invoice.taxRate}%):`, `${currencySymbol}${taxAmount.toFixed(2)}`);
  }
  if (invoice.discount.value > 0) {
    const discountLabel = `Discount (${invoice.discount.type === 'percentage' ? `${invoice.discount.value}%` : `${currencySymbol}${invoice.discount.value.toFixed(2)}`}):`;
    drawTotalLine(discountLabel, `-${currencySymbol}${discountAmount.toFixed(2)}`);
  }
  
  doc.setLineWidth(0.5);
  doc.line(totalsX, totalsY - 3, 195, totalsY - 3);

  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  drawTotalLine('Total:', `${currencySymbol}${total.toFixed(2)}`);

  y = totalsY;


  // --- Notes/Footer ---
  if (invoice.notes) {
    y = Math.max(y + 10, pageHeight - 40);
    if(y >= pageHeight - 30) {
        doc.addPage();
        y = 20;
    }
    doc.setFontSize(10);
    doc.setFont(undefined, 'bold');
    doc.text('Notes:', 15, y);
    doc.setFont(undefined, 'normal');
    y += 5;
    const notesLines = doc.splitTextToSize(invoice.notes, 180);
    doc.text(notesLines, 15, y);
  }

  // --- Save ---
  doc.save(`Invoice-${invoice.invoiceNumber}.pdf`);
};
