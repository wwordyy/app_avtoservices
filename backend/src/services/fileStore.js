import { readFile } from 'node:fs/promises';
import { prisma } from '../prisma.js';

function toBuffer(content) {
  return Buffer.isBuffer(content) ? content : Buffer.from(content);
}

export async function putFile(name, content) {
  const data = toBuffer(content);
  await prisma.storedFile.upsert({
    where: { name },
    create: { name, content: data },
    update: { content: data },
  });
  return data.length;
}

export async function getFile(name) {
  const row = await prisma.storedFile.findUnique({ where: { name } });
  if (!row) return null;
  return Buffer.from(row.content);
}

export async function getFileOrDisk(name, diskPath) {
  const stored = await getFile(name);
  if (stored) return stored;
  if (!diskPath) return null;
  try {
    const fromDisk = await readFile(diskPath);
    await putFile(name, fromDisk).catch(() => {});
    return fromDisk;
  } catch {
    return null;
  }
}

export async function deleteFile(name) {
  try {
    await prisma.storedFile.delete({ where: { name } });
    return true;
  } catch (err) {
    if (err?.code === 'P2025') return false;
    throw err;
  }
}

export async function listFileNames() {
  const rows = await prisma.storedFile.findMany({ select: { name: true } });
  return rows.map((row) => row.name);
}

export const saveStoredFile = putFile;
export const readStoredFile = getFile;
export const deleteStoredFile = deleteFile;
export const listStoredFileNames = listFileNames;
