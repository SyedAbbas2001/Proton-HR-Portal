// Width of text exactly as it is DRAWN. pdf-lib's own measuring applies kerning (e.g. the "Yo" pair is pulled
// closer), but drawing does not, so measuring whole words puts the next word too close. Measuring letter
// by letter matches what ends up on the page.
export function textWidth(font, text, size) {
  let w = 0;
  for (const ch of String(text)) w += font.widthOfTextAtSize(ch, size);
  return w;
}
