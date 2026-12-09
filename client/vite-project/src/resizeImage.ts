// Przycina zdjęcie do kwadratu i zmniejsza je, żeby zmieściło się w bazie
export async function resizeImage(file: File, size = 160): Promise<string> {
  const image = await createImageBitmap(file)
  const side = Math.min(image.width, image.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size

  const context = canvas.getContext('2d')!
  context.fillStyle = '#fff' // JPG nie ma przezroczystości
  context.fillRect(0, 0, size, size)
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size)
  image.close()

  return canvas.toDataURL('image/jpeg', 0.85)
}

// Zmniejsza obrazek wpisu (zachowuje proporcje), żeby zmieścił się w bazie
export async function resizeImageToFit(file: File, maxSide = 1200): Promise<string> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)

  const context = canvas.getContext('2d')!
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()

  return canvas.toDataURL('image/jpeg', 0.8)
}
