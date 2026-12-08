let roomImage;

export function drawAirportRoom(ctx, width, height) {
  if (!width || !height) return;
  if (!roomImage) {
    roomImage = new Image();
    roomImage.src = new URL('../assets/airport/room.webp', import.meta.url).href;
  }
  if (!roomImage.complete || !roomImage.naturalWidth) return;

  const scale = Math.max(width / roomImage.naturalWidth, height / roomImage.naturalHeight);
  const cropWidth = width / scale;
  const cropHeight = height / scale;
  const left = (roomImage.naturalWidth - cropWidth) / 2;
  const top = (roomImage.naturalHeight - cropHeight) * 0.53;
  ctx.drawImage(roomImage, left, top, cropWidth, cropHeight, 0, 0, width, height);
}
