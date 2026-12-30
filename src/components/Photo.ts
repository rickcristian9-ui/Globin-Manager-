/** Reduz a foto no próprio aparelho antes de enviar (máx. 1280px, JPEG). */
export async function compressPhoto(file: File): Promise<string> {
  const img = await createImageBitmap(file).catch(() => { throw new Error("Não consegui ler essa imagem."); });
  const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.75);
}
