// ---------------------------------------------------------------------------
// Font Studio – Unicode character name lookup
// ---------------------------------------------------------------------------

/**
 * Get the Unicode character name for a given code point.
 * Returns the official Unicode name or a fallback string.
 *
 * @param codePoint - numeric code point (e.g. 0x0041 for 'A')
 * @returns character name, or '[name not found]'
 */
export function getUnicodeName(codePoint: number): string {
  if (codePoint < 0 || codePoint > 0x10FFFF) return '[name not found]';

  // Try built-in Intl first (most accurate)
  try {
    const formatter = new Intl.DisplayNames(['en'], { type: 'unicodeName' });
    const name = formatter.of(String.fromCodePoint(codePoint));
    if (name && name !== String.fromCodePoint(codePoint)) return name;
  } catch {
    // Intl not available or doesn't support unicodeName
  }

  // Fallback: lookup from our table
  return UNICODE_NAMES[codePoint] || getFallbackName(codePoint);
}

/**
 * Get the name of the Unicode block that contains a code point.
 *
 * @param codePoint - numeric code point
 * @returns block name string
 */
export function getUnicodeBlockName(codePoint: number): string {
  if (codePoint < 0 || codePoint > 0x10FFFF) return '[not assigned]';

  for (const block of UNICODE_BLOCKS) {
    if (codePoint >= block.start && codePoint <= block.end) {
      return block.name;
    }
  }

  return '[not assigned]';
}

/**
 * Check if a code point is assigned (has a character name).
 */
export function isAssigned(codePoint: number): boolean {
  return codePoint in UNICODE_NAMES || codePoint >= 0x20;
}

// ---------------------------------------------------------------------------
// Fallback names for common ranges
// ---------------------------------------------------------------------------

function getFallbackName(cp: number): string {
  if (cp < 0x20) return CONTROL_NAMES[cp] || `[name not found]`;
  if (cp === 0x20) return 'SPACE';
  if (cp === 0x7F) return 'DELETE';
  if (cp >= 0x20 && cp <= 0x7E) return `LATIN SMALL/CAPITAL LETTER`; // Printables
  if (cp >= 0x80 && cp <= 0x9F) return CONTROL_NAMES[cp] || '[name not found]';
  return '[name not found]';
}

const CONTROL_NAMES: Record<number, string> = {
  0x00: 'NULL',
  0x01: 'START OF HEADING',
  0x02: 'START OF TEXT',
  0x03: 'END OF TEXT',
  0x04: 'END OF TRANSMISSION',
  0x05: 'ENQUIRY',
  0x06: 'ACKNOWLEDGE',
  0x07: 'BELL',
  0x08: 'BACKSPACE',
  0x09: 'HORIZONTAL TAB',
  0x0A: 'LINE FEED',
  0x0B: 'VERTICAL TAB',
  0x0C: 'FORM FEED',
  0x0D: 'CARRIAGE RETURN',
  0x0E: 'SHIFT OUT',
  0x0F: 'SHIFT IN',
  0x10: 'DATA LINK ESCAPE',
  0x11: 'DEVICE CONTROL ONE',
  0x12: 'DEVICE CONTROL TWO',
  0x13: 'DEVICE CONTROL THREE',
  0x14: 'DEVICE CONTROL FOUR',
  0x15: 'NEGATIVE ACKNOWLEDGE',
  0x16: 'SYNCHRONOUS IDLE',
  0x17: 'END OF TRANSMISSION BLOCK',
  0x18: 'CANCEL',
  0x19: 'END OF MEDIUM',
  0x1A: 'SUBSTITUTE',
  0x1B: 'ESCAPE',
  0x1C: 'FILE SEPARATOR',
  0x1D: 'GROUP SEPARATOR',
  0x1E: 'RECORD SEPARATOR',
  0x1F: 'UNIT SEPARATOR',
  0x7F: 'DELETE',
  0x80: 'PADDING CHARACTER',
  0x81: 'HIGH OCTET PRESET',
  0x82: 'BREAK PERMITTED HERE',
  0x83: 'NO BREAK HERE',
  0x84: 'INDEX',
  0x85: 'NEXT LINE',
  0x86: 'START OF SELECTED AREA',
  0x87: 'END OF SELECTED AREA',
  0x88: 'CHARACTER TABULATION SET',
  0x89: 'CHARACTER TABULATION WITH JUSTIFICATION',
  0x8A: 'LINE TABULATION SET',
  0x8B: 'PARTIAL LINE FORWARD',
  0x8C: 'PARTIAL LINE BACKWARD',
  0x8D: 'REVERSE LINE FEED',
  0x8E: 'SS2 - SINGLE SHIFT TWO',
  0x8F: 'SS3 - SINGLE SHIFT THREE',
  0x90: 'DCS - DEVICE CONTROL STRING',
  0x91: 'PRIVATE USE ONE',
  0x92: 'PRIVATE USE TWO',
  0x93: 'SET TRANSMISSION STATE',
  0x94: 'CANCEL CHARACTER',
  0x95: 'MESSAGE WAITING',
  0x96: 'START OF GUARDED AREA',
  0x97: 'END OF GUARDED AREA',
  0x98: 'START OF STRING',
  0x99: 'SINGLE GRAPHIC CHARACTER INTRODUCER',
  0x9A: 'SINGLE CHARACTER INTRODUCER',
  0x9B: 'CSI - CONTROL SEQUENCE INTRODUCER',
  0x9C: 'ST - STRING TERMINATOR',
  0x9D: 'OSC - OPERATING SYSTEM COMMAND',
  0x9E: 'MESSAGE BODY',
  0x9F: 'APPLICATION PROGRAM COMMAND',
};

// ---------------------------------------------------------------------------
// Unicode blocks
// ---------------------------------------------------------------------------

interface UnicodeBlock {
  name: string;
  start: number;
  end: number;
}

const UNICODE_BLOCKS: UnicodeBlock[] = [
  { name: 'Basic Latin', start: 0x0000, end: 0x007F },
  { name: 'Latin-1 Supplement', start: 0x0080, end: 0x00FF },
  { name: 'Latin Extended-A', start: 0x0100, end: 0x017F },
  { name: 'Latin Extended-B', start: 0x0180, end: 0x024F },
  { name: 'IPA Extensions', start: 0x0250, end: 0x02AF },
  { name: 'Spacing Modifier Letters', start: 0x02B0, end: 0x02FF },
  { name: 'Combining Diacritical Marks', start: 0x0300, end: 0x036F },
  { name: 'Greek and Coptic', start: 0x0370, end: 0x03FF },
  { name: 'Cyrillic', start: 0x0400, end: 0x04FF },
  { name: 'Armenian', start: 0x0530, end: 0x058F },
  { name: 'Hebrew', start: 0x0590, end: 0x05FF },
  { name: 'Arabic', start: 0x0600, end: 0x06FF },
  { name: 'Syriac', start: 0x0700, end: 0x074F },
  { name: 'Thaana', start: 0x0780, end: 0x07BF },
  { name: 'Devanagari', start: 0x0900, end: 0x097F },
  { name: 'Bengali', start: 0x0980, end: 0x09FF },
  { name: 'Gurmukhi', start: 0x0A00, end: 0x0A7F },
  { name: 'Gujarati', start: 0x0A80, end: 0x0AFF },
  { name: 'Oriya', start: 0x0B00, end: 0x0B7F },
  { name: 'Tamil', start: 0x0B80, end: 0x0BFF },
  { name: 'Telugu', start: 0x0C00, end: 0x0C7F },
  { name: 'Kannada', start: 0x0C80, end: 0x0CFF },
  { name: 'Malayalam', start: 0x0D00, end: 0x0D7F },
  { name: 'Sinhala', start: 0x0D80, end: 0x0DFF },
  { name: 'Thai', start: 0x0E00, end: 0x0E7F },
  { name: 'Lao', start: 0x0E80, end: 0x0EFF },
  { name: 'Tibetan', start: 0x0F00, end: 0x0FFF },
  { name: 'Myanmar', start: 0x1000, end: 0x109F },
  { name: 'Georgian', start: 0x10A0, end: 0x10FF },
  { name: 'Hangul Jamo', start: 0x1100, end: 0x11FF },
  { name: 'Ethiopic', start: 0x1200, end: 0x137F },
  { name: 'Cherokee', start: 0x13A0, end: 0x13FF },
  { name: 'Unified Canadian Aboriginal Syllabics', start: 0x1400, end: 0x167F },
  { name: 'Ogham', start: 0x1680, end: 0x169F },
  { name: 'Runic', start: 0x16A0, end: 0x16FF },
  { name: 'Tagalog', start: 0x1700, end: 0x171F },
  { name: 'Hanunoo', start: 0x1720, end: 0x173F },
  { name: 'Buhid', start: 0x1740, end: 0x175F },
  { name: 'Tagbanwa', start: 0x1760, end: 0x177F },
  { name: 'Khmer', start: 0x1780, end: 0x17FF },
  { name: 'Mongolian', start: 0x1800, end: 0x18AF },
  { name: 'Limbu', start: 0x1900, end: 0x194F },
  { name: 'Tai Le', start: 0x1950, end: 0x197F },
  { name: 'Khmer Symbols', start: 0x19E0, end: 0x19FF },
  { name: 'Phonetic Extensions', start: 0x1D00, end: 0x1D7F },
  { name: 'Latin Extended Additional', start: 0x1E00, end: 0x1EFF },
  { name: 'Greek Extended', start: 0x1F00, end: 0x1FFF },
  { name: 'General Punctuation', start: 0x2000, end: 0x206F },
  { name: 'Superscripts and Subscripts', start: 0x2070, end: 0x209F },
  { name: 'Currency Symbols', start: 0x20A0, end: 0x20CF },
  { name: 'Combining Marks for Symbols', start: 0x20D0, end: 0x20FF },
  { name: 'Letterlike Symbols', start: 0x2100, end: 0x214F },
  { name: 'Number Forms', start: 0x2150, end: 0x218F },
  { name: 'Arrows', start: 0x2190, end: 0x21FF },
  { name: 'Mathematical Operators', start: 0x2200, end: 0x22FF },
  { name: 'Miscellaneous Technical', start: 0x2300, end: 0x23FF },
  { name: 'Control Pictures', start: 0x2400, end: 0x243F },
  { name: 'Optical Character Recognition', start: 0x2440, end: 0x245F },
  { name: 'Enclosed Alphanumerics', start: 0x2460, end: 0x24FF },
  { name: 'Box Drawing', start: 0x2500, end: 0x257F },
  { name: 'Block Elements', start: 0x2580, end: 0x259F },
  { name: 'Geometric Shapes', start: 0x25A0, end: 0x25FF },
  { name: 'Miscellaneous Symbols', start: 0x2600, end: 0x26FF },
  { name: 'Dingbats', start: 0x2700, end: 0x27BF },
  { name: 'Miscellaneous Mathematical Symbols-A', start: 0x27C0, end: 0x27EF },
  { name: 'Braille Patterns', start: 0x2800, end: 0x28FF },
  { name: 'Supplemental Arrows-A', start: 0x27F0, end: 0x27FF },
  { name: 'Supplemental Arrows-B', start: 0x2900, end: 0x297F },
  { name: 'Miscellaneous Mathematical Symbols-B', start: 0x2980, end: 0x29FF },
  { name: 'Supplemental Mathematical Operators', start: 0x2A00, end: 0x2AFF },
  { name: 'CJK Symbols and Punctuation', start: 0x3000, end: 0x303F },
  { name: 'Hiragana', start: 0x3040, end: 0x309F },
  { name: 'Katakana', start: 0x30A0, end: 0x30FF },
  { name: 'Bopomofo', start: 0x3100, end: 0x312F },
  { name: 'Hangul Compatibility Jamo', start: 0x3130, end: 0x318F },
  { name: 'Kanbun', start: 0x3190, end: 0x319F },
  { name: 'CJK Strokes', start: 0x31C0, end: 0x31EF },
  { name: 'Katakana Phonetic Extensions', start: 0x31F0, end: 0x31FF },
  { name: 'Enclosed CJK Letters and Months', start: 0x3200, end: 0x32FF },
  { name: 'CJK Compatibility', start: 0x3300, end: 0x33FF },
  { name: 'CJK Unified Ideographs Extension A', start: 0x3400, end: 0x4DB5 },
  { name: 'Yijing Hexagram Symbols', start: 0x4DC0, end: 0x4DFF },
  { name: 'CJK Unified Ideographs', start: 0x4E00, end: 0x9FFF },
  { name: 'Yi Syllables', start: 0xA000, end: 0xA4CF },
  { name: 'Yi Radicals', start: 0xA490, end: 0xA4CF },
  { name: 'Hangul Syllables', start: 0xAC00, end: 0xD7AF },
  { name: 'High Surrogates', start: 0xD800, end: 0xDBFF },
  { name: 'Low Surrogates', start: 0xDC00, end: 0xDFFF },
  { name: 'Private Use Area', start: 0xE000, end: 0xF8FF },
  { name: 'CJK Compatibility Ideographs', start: 0xF900, end: 0xFAFF },
  { name: 'Alphabetic Presentation Forms', start: 0xFB00, end: 0xFB4F },
  { name: 'Arabic Presentation Forms-A', start: 0xFB50, end: 0xFDFF },
  { name: 'Variation Selectors', start: 0xFE00, end: 0xFE0F },
  { name: 'Combining Half Marks', start: 0xFE20, end: 0xFE2F },
  { name: 'CJK Compatibility Forms', start: 0xFE30, end: 0xFE4F },
  { name: 'Small Form Variants', start: 0xFE50, end: 0xFE6F },
  { name: 'Arabic Presentation Forms-B', start: 0xFE70, end: 0xFEFF },
  { name: 'Specials', start: 0xFFF0, end: 0xFFFD },
  { name: 'Halfwidth and Fullwidth Forms', start: 0xFF00, end: 0xFFEF },
  { name: 'Musical Symbols', start: 0x1D000, end: 0x1D0FF },
  { name: 'Tai Xuan Jing Symbols', start: 0x1D300, end: 0x1D35F },
  { name: 'Mathematical Alphanumeric Symbols', start: 0x1D400, end: 0x1D7FF },
  { name: 'CJK Unified Ideographs Extension B', start: 0x20000, end: 0x2A6DF },
  { name: 'CJK Compatibility Ideographs Supplement', start: 0x2F800, end: 0x2FA1F },
];

// ---------------------------------------------------------------------------
// Unicode character names table (common characters only)
// This is a subset – the full table would be ~140k entries.
// For comprehensive coverage, use Intl.DisplayNames or a dedicated data file.
// ---------------------------------------------------------------------------

const UNICODE_NAMES: Record<number, string> = {};

// Populate with common ASCII names
const asciiNames: [number, string][] = [
  [0x0020, 'SPACE'],
  [0x0021, 'EXCLAMATION MARK'],
  [0x0022, 'QUOTATION MARK'],
  [0x0023, 'NUMBER SIGN'],
  [0x0024, 'DOLLAR SIGN'],
  [0x0025, 'PERCENT SIGN'],
  [0x0026, 'AMPERSAND'],
  [0x0027, 'APOSTROPHE'],
  [0x0028, 'LEFT PARENTHESIS'],
  [0x0029, 'RIGHT PARENTHESIS'],
  [0x002A, 'ASTERISK'],
  [0x002B, 'PLUS SIGN'],
  [0x002C, 'COMMA'],
  [0x002D, 'HYPHEN-MINUS'],
  [0x002E, 'FULL STOP'],
  [0x002F, 'SOLIDUS'],
  [0x0030, 'DIGIT ZERO'],
  [0x0031, 'DIGIT ONE'],
  [0x0032, 'DIGIT TWO'],
  [0x0033, 'DIGIT THREE'],
  [0x0034, 'DIGIT FOUR'],
  [0x0035, 'DIGIT FIVE'],
  [0x0036, 'DIGIT SIX'],
  [0x0037, 'DIGIT SEVEN'],
  [0x0038, 'DIGIT EIGHT'],
  [0x0039, 'DIGIT NINE'],
  [0x003A, 'COLON'],
  [0x003B, 'SEMICOLON'],
  [0x003C, 'LESS-THAN SIGN'],
  [0x003D, 'EQUALS SIGN'],
  [0x003E, 'GREATER-THAN SIGN'],
  [0x003F, 'QUESTION MARK'],
  [0x0040, 'COMMERCIAL AT'],
  [0x0041, 'LATIN CAPITAL LETTER A'],
  [0x0042, 'LATIN CAPITAL LETTER B'],
  [0x0043, 'LATIN CAPITAL LETTER C'],
  [0x0044, 'LATIN CAPITAL LETTER D'],
  [0x0045, 'LATIN CAPITAL LETTER E'],
  [0x0046, 'LATIN CAPITAL LETTER F'],
  [0x0047, 'LATIN CAPITAL LETTER G'],
  [0x0048, 'LATIN CAPITAL LETTER H'],
  [0x0049, 'LATIN CAPITAL LETTER I'],
  [0x004A, 'LATIN CAPITAL LETTER J'],
  [0x004B, 'LATIN CAPITAL LETTER K'],
  [0x004C, 'LATIN CAPITAL LETTER L'],
  [0x004D, 'LATIN CAPITAL LETTER M'],
  [0x004E, 'LATIN CAPITAL LETTER N'],
  [0x004F, 'LATIN CAPITAL LETTER O'],
  [0x0050, 'LATIN CAPITAL LETTER P'],
  [0x0051, 'LATIN CAPITAL LETTER Q'],
  [0x0052, 'LATIN CAPITAL LETTER R'],
  [0x0053, 'LATIN CAPITAL LETTER S'],
  [0x0054, 'LATIN CAPITAL LETTER T'],
  [0x0055, 'LATIN CAPITAL LETTER U'],
  [0x0056, 'LATIN CAPITAL LETTER V'],
  [0x0057, 'LATIN CAPITAL LETTER W'],
  [0x0058, 'LATIN CAPITAL LETTER X'],
  [0x0059, 'LATIN CAPITAL LETTER Y'],
  [0x005A, 'LATIN CAPITAL LETTER Z'],
  [0x005B, 'LEFT SQUARE BRACKET'],
  [0x005C, 'REVERSE SOLIDUS'],
  [0x005D, 'RIGHT SQUARE BRACKET'],
  [0x005E, 'CIRCUMFLEX ACCENT'],
  [0x005F, 'LOW LINE'],
  [0x0060, 'GRAVE ACCENT'],
  [0x0061, 'LATIN SMALL LETTER A'],
  [0x0062, 'LATIN SMALL LETTER B'],
  [0x0063, 'LATIN SMALL LETTER C'],
  [0x0064, 'LATIN SMALL LETTER D'],
  [0x0065, 'LATIN SMALL LETTER E'],
  [0x0066, 'LATIN SMALL LETTER F'],
  [0x0067, 'LATIN SMALL LETTER G'],
  [0x0068, 'LATIN SMALL LETTER H'],
  [0x0069, 'LATIN SMALL LETTER I'],
  [0x006A, 'LATIN SMALL LETTER J'],
  [0x006B, 'LATIN SMALL LETTER K'],
  [0x006C, 'LATIN SMALL LETTER L'],
  [0x006D, 'LATIN SMALL LETTER M'],
  [0x006E, 'LATIN SMALL LETTER N'],
  [0x006F, 'LATIN SMALL LETTER O'],
  [0x0070, 'LATIN SMALL LETTER P'],
  [0x0071, 'LATIN SMALL LETTER Q'],
  [0x0072, 'LATIN SMALL LETTER R'],
  [0x0073, 'LATIN SMALL LETTER S'],
  [0x0074, 'LATIN SMALL LETTER T'],
  [0x0075, 'LATIN SMALL LETTER U'],
  [0x0076, 'LATIN SMALL LETTER V'],
  [0x0077, 'LATIN SMALL LETTER W'],
  [0x0078, 'LATIN SMALL LETTER X'],
  [0x0079, 'LATIN SMALL LETTER Y'],
  [0x007A, 'LATIN SMALL LETTER Z'],
  [0x007B, 'LEFT CURLY BRACKET'],
  [0x007C, 'VERTICAL LINE'],
  [0x007D, 'RIGHT CURLY BRACKET'],
  [0x007E, 'TILDE'],
];

for (const [cp, name] of asciiNames) {
  UNICODE_NAMES[cp] = name;
}
