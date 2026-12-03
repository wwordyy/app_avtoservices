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

export function actFileName(id) {
  return `act-${id}.pdf`;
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

function itemName(item) {
  return item.service?.name || item.part?.name || 'Позиция';
}

export async function writeActPdf(order) {
  const font = fontPath();
  const content = await renderPdf((doc) => {
    if (font) doc.font(font);
    doc.fontSize(18).text(`Акт выполненных работ №${order.id}`);
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Дата: ${when(order.closedAt ?? new Date())}`);
    doc.text(`Клиент: ${order.car?.client?.fullName ?? '—'}`);
    doc.text(`Автомобиль: ${order.car?.makeModel ?? '—'}, ${order.car?.plateNumber ?? '—'}`);
    if (order.mechanic?.user?.fullName) {
      doc.text(`Механик: ${order.mechanic.user.fullName}`);
    }
    doc.moveDown();
    doc.text('Работы и материалы:');
    for (const item of order.items ?? []) {
      const line = `${itemName(item)} — ${item.quantity} × ${money(item.price)} = ${money(item.quantity * item.price)}`;
      doc.text(`• ${line}`);
    }
    doc.moveDown();
    doc.fontSize(12).text(`Итого: ${money(order.totalAmount)}`);
    if (order.payment) {
      doc.fontSize(11).text(`Оплата: ${money(order.payment.amount)}, ${order.payment.method}`);
    }
  });
  const fileName = actFileName(order.id);
  await saveStoredFile(fileName, content);
  return fileName;
}
