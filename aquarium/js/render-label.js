// Text baselines align font metrics, which can leave the visible glyph off-center.
export function centerTextY(context, text, centerY) {
  const {actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent} = context.measureText(text);
  if (Number.isFinite(ascent) && Number.isFinite(descent) && ascent + descent > 0) {
    return centerY + (ascent - descent) / 2;
  }
  return centerY;
}
