// ---------------------------------------------------------------------------
// Font Studio – Sample text strings for test drive
// ---------------------------------------------------------------------------

export interface SampleText {
  name: string;
  text: string;
  script?: string;
}

/**
 * Predefined sample texts for testing fonts.
 * Each includes a name, the text string, and optionally the script/category.
 */
export const sampleTexts: SampleText[] = [
  {
    name: 'Basic Latin',
    text: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ\nabcdefghijklmnopqrstuvwxyz\n0123456789',
    script: 'Latin',
  },
  {
    name: 'Punctuation',
    text: '.,;:!?\'"()-[]{}.../\n@#$%&*+=<>|~^',
    script: 'Latin',
  },
  {
    name: 'Common Words',
    text: 'The quick brown fox jumps over the lazy dog\nPack my box with five dozen liquor jugs\nHow vexingly quick daft zebras jump',
    script: 'Latin',
  },
  {
    name: 'Pangram (English)',
    text: 'The quick brown fox jumps over the lazy dog',
    script: 'Latin',
  },
  {
    name: 'Numbers',
    text: '0123456789\n1234567890\n1st 2nd 3rd 4th 5th 6th 7th 8th 9th 10th',
    script: 'Latin',
  },
  {
    name: 'Currency',
    text: '$100 €250 £500 ¥1000\n₹500 ₿1.5 ¢25',
    script: 'Latin',
  },
  {
    name: 'Mathematical',
    text: '+ - × ÷ = ≠ ≈ ≤ ≥ ± √ ∞\n∑ ∏ ∫ ∂ ∇ √ ∛ ∜',
    script: 'Latin',
  },
  {
    name: 'Quotation',
    text: '"Hello, World!"\n\'This is a test.\'\n"Double" and \'single\' quotes',
    script: 'Latin',
  },
  {
    name: 'Paragraph',
    text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    script: 'Latin',
  },
  {
    name: 'Extended Latin',
    text: 'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞß\nàáâãäåæçèéêëìíîïðñòóôõöøùúûüýþÿ',
    script: 'Latin Extended',
  },
  {
    name: 'Diacritics',
    text: 'āăąćĉċčđēĕėęěĝğġģĥħĩīĭįıĵķĸĺļľŀłńņňŉŋōŏőœŕŗřśŝşšţťŧũūŭůűųŵŷźżž',
    script: 'Latin Extended',
  },
  {
    name: 'Greek',
    text: 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ\nαβγδεζηθικλμνξοπρστυφχψω',
    script: 'Greek',
  },
  {
    name: 'Cyrillic',
    text: 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ\nабвгдежзийклмнопрстуфхцчшщъыьэюя',
    script: 'Cyrillic',
  },
  {
    name: 'Arabic Digits',
    text: '٠١٢٣٤٤٥٦٧٨٩',
    script: 'Arabic',
  },
  {
    name: 'Arabic Letters',
    text: 'ء آ أ ؤ إ ئ ء ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي',
    script: 'Arabic',
  },
  {
    name: 'Hebrew',
    text: 'אבגדהוזחטיכלמנסעפצקרשת',
    script: 'Hebrew',
  },
  {
    name: 'Devanagari',
    text: 'अआइईउऊएऐओऔकखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह',
    script: 'Devanagari',
  },
  {
    name: 'Thai',
    text: 'กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ',
    script: 'Thai',
  },
  {
    name: 'CJK Common',
    text: '你好世界测试字体一二三四五六七八九十百千万',
    script: 'Chinese',
  },
  {
    name: 'Korean',
    text: '가나다라마바사아자차카타파하',
    script: 'Korean',
  },
  {
    name: 'Japanese',
    text: 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめも',
    script: 'Japanese',
  },
  {
    name: 'Emoji Test',
    text: '😀 🎨 🖌️ ✏️ 🔤 📝 💡 🔧 ⚙️ 🎯',
    script: 'Emoji',
  },
  {
    name: 'Typographic Quotes',
    text: '"Hello" \u2018world\u2019\n"Bonjour" \u2018monde\u2019\n\u201eGuten\u201c \u201aTag\u2019',
    script: 'Latin',
  },
  {
    name: 'Dashes & Hyphens',
    text: '- – — − ÷ × ⋅ ∙\n2024-01-15 — Updated',
    script: 'Latin',
  },
  {
    name: 'Accented Capitals',
    text: 'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝ',
    script: 'Latin Extended',
  },
  {
    name: 'Full ASCII Range',
    text: ' !"#$%&\'()*+,-./\n0123456789:;<=>?\n@ABCDEFGHIJKLMNO\nPQRSTUVWXYZ[\\]^_\n`abcdefghijklmno\npqrstuvwxyz{|}~',
    script: 'Latin',
  },
];

/**
 * Get a sample text by name.
 */
export function getSampleText(name: string): SampleText | undefined {
  return sampleTexts.find((s) => s.name === name);
}

/**
 * Get all sample texts for a given script.
 */
export function getSampleTextsByScript(script: string): SampleText[] {
  return sampleTexts.filter((s) => s.script === script);
}

/**
 * Get all unique script names available.
 */
export function getSampleScripts(): string[] {
  const scripts = new Set(sampleTexts.map((s) => s.script).filter(Boolean));
  return Array.from(scripts) as string[];
}
