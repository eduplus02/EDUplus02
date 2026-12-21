// Supabase Storage helper'ları
// Dosya yükleme, silme, URL alma

import { supabase } from './supabaseClient';

const BUCKET_NAME = 'message-attachments';

/**
 * Dosya yükle
 * @param {File} file - Yüklenecek dosya
 * @param {string} folder - Klasör (varsayılan: 'messages')
 * @returns {Promise<object>} - { url, path, name, type, size }
 */
export async function uploadFile(file, folder = 'messages') {
  // Dosya adını güvenli hale getir
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileName = `${Date.now()}-${safeName}`;
  const filePath = `${folder}/${fileName}`;

  // Yükle
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    console.error('❌ Dosya yükleme hatası:', error);
    throw new Error(error.message || 'Dosya yüklenemedi');
  }

  // Public URL al
  const { data: urlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return {
    url: urlData.publicUrl,
    path: filePath,
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
  };
}

/**
 * Dosya sil
 * @param {string} filePath - Silinecek dosyanın path'i
 */
export async function deleteFile(filePath) {
  if (!filePath) return false;

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([filePath]);

  if (error) {
    console.error('❌ Dosya silme hatası:', error);
    throw new Error(error.message || 'Dosya silinemedi');
  }

  return true;
}

/**
 * Dosyanın public URL'ini al
 * @param {string} filePath
 */
export function getPublicUrl(filePath) {
  if (!filePath) return '';

  const { data } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return data.publicUrl;
}

/**
 * Dosya boyutunu okunabilir formata çevir
 */
export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
export async function uploadBackground(file, institutionId) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileName = `bg-${institutionId}-${Date.now()}-${safeName}`;
  const filePath = `backgrounds/${fileName}`;

  const { data, error } = await supabase.storage
    .from('message-attachments')
    .upload(filePath, file, { cacheControl: '3600', upsert: true });

  if (error) {
    console.error('❌ Arkaplan yükleme hatası:', error);
    throw new Error(error.message || 'Arkaplan yüklenemedi');
  }

  const { data: urlData } = supabase.storage
    .from('message-attachments')
    .getPublicUrl(filePath);

  return { url: urlData.publicUrl, path: filePath };
}