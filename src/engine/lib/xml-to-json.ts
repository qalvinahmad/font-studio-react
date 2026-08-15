// ---------------------------------------------------------------------------
// Font Studio – Simple XML to JSON parser
// ---------------------------------------------------------------------------

/**
 * Parse an XML string into a plain JavaScript object tree.
 *
 * Handles elements, attributes, text content, and nesting.
 * Designed for SVG Font and similar XML formats – not a full XML parser.
 *
 * @param xmlString - raw XML string
 * @returns parsed object tree
 */
export function xmlToJson(xmlString: string): any {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');

  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error(`XML parse error: ${parseError.textContent}`);
  }

  return nodeToObj(doc.documentElement);
}

// ---------------------------------------------------------------------------
// Recursive node converter
// ---------------------------------------------------------------------------

function nodeToObj(node: ChildNode): any {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent?.trim() || '';
    return text || undefined;
  }

  if (node.nodeType === Node.COMMENT_NODE) {
    return undefined;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return undefined;
  }

  const el = node as Element;
  const obj: Record<string, any> = {};

  // Add attributes as '$' key
  if (el.attributes.length > 0) {
    const attrs: Record<string, string> = {};
    for (let i = 0; i < el.attributes.length; i++) {
      const attr = el.attributes[i];
      attrs[attr.name] = attr.value;
    }
    obj['$'] = attrs;
  }

  // Process child nodes
  const childMap: Record<string, any[]> = {};

  for (const child of el.childNodes) {
    const childObj = nodeToObj(child);
    if (childObj === undefined) continue;

    if (child.nodeType === Node.TEXT_NODE) {
      // Text content
      if (typeof childObj === 'string') {
        if (!obj['_']) {
          obj['_'] = childObj;
        } else {
          obj['_'] += childObj;
        }
      }
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const childEl = child as Element;
      const tagName = childEl.tagName;

      if (!childMap[tagName]) {
        childMap[tagName] = [];
      }
      childMap[tagName].push(childObj);
    }
  }

  // Merge child elements into the object
  for (const [tag, children] of Object.entries(childMap)) {
    if (children.length === 1) {
      // Single child: store directly (also store with '-xmlns' suffix for compatibility)
      obj[tag] = children[0];
      obj[tag + '-xmlns'] = children[0]; // Compatibility with Glyphr Studio
    } else {
      // Multiple children with same tag: store as array
      obj[tag] = children;
      obj[tag + '-xmlns'] = children;
    }
  }

  return obj;
}

/**
 * Convert XML to a compact string representation (for debugging).
 */
export function xmlToCompactString(xml: string): string {
  return xml
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();
}

/**
 * Validate that a string is well-formed XML.
 * Returns null if valid, or an error message if invalid.
 */
export function validateXml(xmlString: string): string | null {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, 'application/xml');
    const error = doc.querySelector('parsererror');
    if (error) {
      return error.textContent || 'Unknown XML parse error';
    }
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : 'Unknown error';
  }
}
