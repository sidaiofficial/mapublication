import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { env, useSupabase, STORAGE_PATHS } from '../config/env.js';
import { supabaseAdmin } from './supabase.js';
import { sanitizeFilename } from './security.js';

async function ensureDirs() {
  for (const dir of [STORAGE_PATHS.privatePdfs, STORAGE_PATHS.previews, STORAGE_PATHS.covers]) {
    await fsp.mkdir(dir, { recursive: true });
  }
}

export async function uploadPrivatePdf(buffer, originalName) {
  const filename = sanitizeFilename(originalName, 'journal.pdf');
  if (useSupabase && supabaseAdmin) {
    const { error } = await supabaseAdmin.storage
      .from(env.privatePdfBucket)
      .upload(filename, buffer, {
        contentType: 'application/pdf',
        upsert: false,
      });
    if (error) throw new Error(`Private PDF upload failed: ${error.message}`);
    return filename;
  }

  await ensureDirs();
  const target = path.join(STORAGE_PATHS.privatePdfs, filename);
  await fsp.writeFile(target, buffer);
  return filename;
}

export async function uploadPublicAsset(buffer, originalName, contentType, folder = 'covers') {
  const filename = sanitizeFilename(originalName, 'asset');
  if (useSupabase && supabaseAdmin) {
    const storagePath = `${folder}/${filename}`;
    const { error } = await supabaseAdmin.storage
      .from(env.publicAssetBucket)
      .upload(storagePath, buffer, {
        contentType,
        upsert: false,
      });
    if (error) throw new Error(`Asset upload failed: ${error.message}`);
    const { data } = supabaseAdmin.storage.from(env.publicAssetBucket).getPublicUrl(storagePath);
    return data.publicUrl;
  }

  await ensureDirs();
  const dir = folder === 'previews' ? STORAGE_PATHS.previews : STORAGE_PATHS.covers;
  const target = path.join(dir, filename);
  await fsp.writeFile(target, buffer);
  return `/api/assets/${folder}/${filename}`;
}

export async function getPrivatePdfBuffer(storagePath) {
  if (!storagePath) throw new Error('Missing PDF storage path');
  // Prevent directory traversal
  const safeName = path.basename(storagePath);

  if (useSupabase && supabaseAdmin) {
    const { data, error } = await supabaseAdmin.storage
      .from(env.privatePdfBucket)
      .download(safeName);
    if (error) throw new Error(`Unable to fetch PDF from storage: ${error.message}`);
    const arrayBuf = await data.arrayBuffer();
    return Buffer.from(arrayBuf);
  }

  const filePath = path.join(STORAGE_PATHS.privatePdfs, safeName);
  if (!fs.existsSync(filePath)) {
    throw new Error('PDF file not found in private storage');
  }
  return fsp.readFile(filePath);
}

export async function deletePrivatePdf(storagePath) {
  if (!storagePath) return;
  const safeName = path.basename(storagePath);
  if (useSupabase && supabaseAdmin) {
    await supabaseAdmin.storage.from(env.privatePdfBucket).remove([safeName]);
    return;
  }
  const filePath = path.join(STORAGE_PATHS.privatePdfs, safeName);
  if (fs.existsSync(filePath)) {
    await fsp.unlink(filePath).catch(() => {});
  }
}

export function resolveLocalPublicAsset(folder, filename) {
  const safeFolder = folder === 'previews' ? 'previews' : 'covers';
  const safeName = path.basename(filename);
  const baseDir = safeFolder === 'previews' ? STORAGE_PATHS.previews : STORAGE_PATHS.covers;
  const fullPath = path.join(baseDir, safeName);
  if (!fs.existsSync(fullPath)) return null;
  return fullPath;
}
