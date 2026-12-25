"use client";

/**
 * İstemci tarafı fotoğraf doğrulama ve sıkıştırma yardımcı modülü.
 * Maksimum 720px boyuta ve ~0.82 JPEG kalitesine sıkıştırarak
 * hem Retina ekranlarda net görünüm sağlar hem de veritabanı boyut sınırının altında tutar.
 */
export function compressImageFile(file: File, maxDim = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Lütfen geçerli bir görsel dosyası (JPG, PNG, WEBP) seç."));
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      reject(new Error("Görsel boyutu 15 MB'dan küçük olmalı."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Dosya okunamadı."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Görsel işlenemedi."));
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Görsel sıkıştırma motoru başlatılamadı."));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        let dataUrl = canvas.toDataURL("image/jpeg", 0.82);

        if (dataUrl.length > 600000) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.65);
        }

        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
