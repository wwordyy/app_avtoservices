import fs from 'node:fs';
import PDFDocument from 'pdfkit';
import { saveStoredFile } from '../services/fileStore.js';

function fontPath() {
  return [
    'C:\\Windows\\Fonts\\arial.ttf',
    'C:\\Windows\\Fonts\\Arial.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  ].find((file) => fs.existsSync(file));
}

export function receiptFileName(id) {
  return `receipt-${id}.pdf`;
}

function renderPdf(draw) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    draw(doc);
    doc.end();
  });
}

function money(value) {
  return `${Number(value).toFixed(2)} руб.`;
}

function when(value) {
  return new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
}

export async function writeReceiptPdf(order) {
  const font = fontPath();
  const payment = order.payment;
  const content = await renderPdf((doc) => {
    if (font) doc.font(font);
    doc.fontSize(18).text(`Чек №${order.id}`);
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Дата: ${when(payment?.paidAt ?? new Date())}`);
    doc.text(`Клиент: ${order.car?.client?.fullName ?? '—'}`);
    doc.text(`Автомобиль: ${order.car?.makeModel ?? '—'}, ${order.car?.plateNumber ?? '—'}`);
    doc.text(`Способ оплаты: ${payment?.method ?? '—'}`);
    if (Number(order.discountPercent) > 0) {
      doc.text(`Скидка: ${Number(order.discountPercent)}%`);
    }
    doc.moveDown();
    doc.fontSize(12).text(`Сумма: ${money(payment?.amount ?? order.totalAmount)}`);
  });
  const fileName = receiptFileName(order.id);
  await saveStoredFile(fileName, content);
  return fileName;
}
