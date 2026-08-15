// ---------------------------------------------------------------------------
// Font Studio – Unicode mapping / conversion tables
// ---------------------------------------------------------------------------

/**
 * Lookup tables for converting between different Unicode representations.
 */
export const unicodeMappings = {
  /**
   * Map of common ligature glyph names to their component code points.
   * Key is the ligature hex ID (e.g. "0x00660x0069" for "fi"),
   * value is the array of component code points.
   */
  ligatureComponents: LIGATURE_COMPONENTS as Record<string, number[]>,

  /**
   * Map of combining mark categories to their base characters.
   */
  combiningMarks: COMBINING_MARKS as Record<number, string>,

  /**
   * Map of common alternate forms (small caps, oldstyle figures, etc.)
   */
  alternateForms: ALTERNATE_FORMS as Record<number, number[]>,
};

// ---------------------------------------------------------------------------
// Ligature component mappings
// ---------------------------------------------------------------------------

const LIGATURE_COMPONENTS: Record<string, number[]> = {
  '0x00660x0069': [0x0066, 0x0069], // fi
  '0x00660x006C': [0x0066, 0x006C], // fl
  '0x00660x0066': [0x0066, 0x0066], // ff
  '0x00660x00660x0069': [0x0066, 0x0066, 0x0069], // ffi
  '0x00660x00660x006C': [0x0066, 0x0066, 0x006C], // ffl
  '0x00660x0062': [0x0066, 0x0062], // fb (some fonts)
  '0x00660x0070': [0x0066, 0x0070], // fp (some fonts)
  '0x01410x006F': [0x0141, 0x006F], // Ło
  '0x00540x0068': [0x0054, 0x0068], // Th
  '0x00740x0068': [0x0074, 0x0068], // th
};

// ---------------------------------------------------------------------------
// Combining mark base character mappings
// ---------------------------------------------------------------------------

const COMBINING_MARKS: Record<number, string> = {
  // Combining Diacritical Marks
  0x0300: 'grave',
  0x0301: 'acute',
  0x0302: 'circumflex',
  0x0303: 'tilde',
  0x0304: 'macron',
  0x0305: 'overline',
  0x0306: 'breve',
  0x0307: 'dot above',
  0x0308: 'diaeresis',
  0x0309: 'hook above',
  0x030A: 'ring above',
  0x030B: 'double acute',
  0x030C: 'caron',
  0x030D: 'vertical line above',
  0x030E: 'double vertical line above',
  0x030F: 'double grave',
  0x0310: 'candrabindu',
  0x0311: 'inverted breve',
  0x0312: 'turned comma above',
  0x0313: 'comma above',
  0x0314: 'reversed comma above',
  0x0315: 'comma above right',
  0x0316: 'grave below',
  0x0317: 'acute below',
  0x0318: 'left tack below',
  0x0319: 'right tack below',
  0x031A: 'left angle above',
  0x031B: 'horn',
  0x031C: 'left half ring below',
  0x031D: 'up tack below',
  0x031E: 'down tack below',
  0x031F: 'plus sign below',
  0x0320: 'minus sign below',
  0x0321: 'palatalized hook below',
  0x0322: 'retroflex hook below',
  0x0323: 'dot below',
  0x0324: 'diaeresis below',
  0x0325: 'ring below',
  0x0326: 'comma below',
  0x0327: 'cedilla',
  0x0328: 'ogonek',
  0x0329: 'vertical line below',
  0x032A: 'bridge below',
  0x032B: 'inverted double arch below',
  0x032C: 'caron below',
  0x032D: 'circumflex below',
  0x032E: 'breve below',
  0x032F: 'inverted breve below',
  0x0330: 'tilde below',
  0x0331: 'macron below',
  0x0332: 'low line',
  0x0333: 'double low line',
  0x0334: 'tilde overlay',
  0x0335: 'stroke overlay',
  0x0336: 'long stroke overlay',
  0x0337: 'short solidus overlay',
  0x0338: 'long solidus overlay',
  0x0339: 'right half ring below',
  0x033A: 'inverted bridge below',
  0x033B: 'square below',
  0x033C: 'seagull below',
  0x033D: 'x above',
  0x033E: 'vertical tilde',
  0x033F: 'double overline',
  0x0340: 'grave tone mark',
  0x0341: 'acute tone mark',
  0x0342: 'perispomeni (Greek)',
  0x0343: 'koronis (Greek)',
  0x0344: 'dialytika tonos (Greek)',
  0x0345: 'ypogegrammeni (Greek)',
  0x0346: 'bridge above',
  0x0347: 'equals sign below',
  0x0348: 'double vertical line below',
  0x0349: 'left angle below',
  0x034A: 'not tilde above',
  0x034B: 'homothetic above',
  0x034C: 'almost equal to above',
  0x034D: 'left right arrow below',
  0x034E: 'upwards arrow below',
  0x034F: 'combining grapheme joiner',
  0x0350: 'right arrowhead above',
  0x0351: 'left half ring above',
  0x0352: 'fermata',
  0x0353: 'x below',
  0x0354: 'left arrowhead below',
  0x0355: 'right arrowhead below',
  0x0356: 'right arrowhead and up arrowhead below',
  0x0357: 'right half ring above',
  0x0358: 'dot above right',
  0x0359: 'asterisk below',
  0x035A: 'double ring below',
  0x035B: 'zigzag above',
  0x035C: 'double breve below',
  0x035D: 'double breve',
  0x035E: 'double macron',
  0x035F: 'double macron below',
  0x0360: 'double tilde',
  0x0361: 'double inverted breve',
  0x0362: 'double rightwards arrow below',
  0x0363: 'double low tone mark',
  0x0364: 'crown',
  0x0365: 'combining latin small letter o',
  0x0366: 'combining latin small letter u',
  0x0367: 'combining latin small letter c',
  0x0368: 'combining latin small letter d',
  0x0369: 'combining latin small letter e',
  0x036A: 'combining latin small letter h',
  0x036B: 'combining latin small letter m',
  0x036C: 'combining latin small letter r',
  0x036D: 'combining latin small letter t',
  0x036E: 'combining latin small letter v',
  0x036F: 'combining latin small letter x',
};

// ---------------------------------------------------------------------------
// Alternate form mappings (common alternates)
// ---------------------------------------------------------------------------

const ALTERNATE_FORMS: Record<number, number[]> = {
  // Small Caps → Uppercase mapping
  0x1D00: [0x0041], // ᴀ → A
  0x1D01: [0x00C6], // ᴁ → Æ
  0x1D02: [0x00E6], // ᴂ → æ
  0x1D03: [0x0042], // ᴃ → B
  0x1D04: [0x0043], // ᴄ → C
  0x1D05: [0x0044], // ᴅ → D
  0x1D06: [0x00D0], // ᴆ → Ð
  0x1D07: [0x0045], // ᴇ → E
  0x1D08: [0x018E], // ᴈ → Ǝ
  0x1D09: [0x0049], // ᴉ → I
  0x1D0A: [0x004A], // ᴊ → J
  0x1D0B: [0x004B], // ᴋ → K
  0x1D0C: [0x0141], // ᴌ → Ł
  0x1D0D: [0x004D], // ᴍ → M
  0x1D0E: [0x004E], // ᴎ → N
  0x1D0F: [0x004F], // ᴏ → O
  0x1D10: [0x00D8], // ᴐ → Ø
  0x1D18: [0x0050], // ᴘ → P
  0x1D19: [0x0052], // ᴙ → R
  0x1D1A: [0x0280], // ᴚ → Ʀ
  0x1D1B: [0x0054], // ᴛ → T
  0x1D1C: [0x0055], // ᴜ → U
  0x1D20: [0x0056], // ᴠ → V
  0x1D21: [0x0057], // ᴡ → W
  0x1D22: [0x0058], // ᴢ → X
  0x1D23: [0x0179], // ᴣ → Ź
  0x1D6A: [0x03C5], // ᵪ → υ
  0x1D6B: [0x0075], // ᵫ → u
};

/**
 * Look up alternate forms for a code point.
 */
export function getAlternateForms(codePoint: number): number[] {
  return ALTERNATE_FORMS[codePoint] || [];
}

/**
 * Look up combining marks for a code point.
 */
export function getCombiningMarkName(codePoint: number): string | null {
  return COMBINING_MARKS[codePoint] || null;
}

/**
 * Look up ligature components for a ligature hex string.
 */
export function getLigatureComponents(ligHex: string): number[] | null {
  return LIGATURE_COMPONENTS[ligHex] || null;
}
