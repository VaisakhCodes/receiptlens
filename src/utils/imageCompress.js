function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const image = new Image();
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.onload = () => { image.src = reader.result; };
    image.onerror = () => reject(new Error('Could not decode the image. Try another photo.'));
    image.onload = () => resolve(image);
    reader.readAsDataURL(file);
  });
}

export async function compressReceiptImage(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file?.type)) {
    throw new Error('Choose a JPG, PNG or WebP image.');
  }

  const image = await readImage(file);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Image processing is unavailable in this browser.');

  const { naturalWidth: width, naturalHeight: height } = image;
  let scale = Math.min(1, 1600 / Math.max(width, height));

  // Reduce dimensions for noisy photos while keeping JPEG quality constant.
  while (true) {
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const previewUrl = canvas.toDataURL('image/jpeg', 0.82);
    const base64 = previewUrl.split(',')[1];
    if (!base64) throw new Error('Could not compress the receipt.');
    const compressedSizeBytes = Math.floor(base64.replace(/=+$/, '').length * 3 / 4);
    if (base64.length <= 900_000) {
      return { base64, mimeType: 'image/jpeg', previewUrl, originalSizeBytes: file.size, compressedSizeBytes };
    }
    scale *= 0.85;
  }
}
