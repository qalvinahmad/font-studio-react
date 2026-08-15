// ---------------------------------------------------------------------------
// Font Studio – SVG outline (path data) importer
// ---------------------------------------------------------------------------

import type { ShapeData, PathData, PathPointData, CoordData } from '../types';

/**
 * Parse an SVG string and extract all shapes from `<path>`, `<rect>`,
 * `<circle>`, `<ellipse>`, and `<polygon>` elements.
 *
 * @param svgString - raw SVG markup
 * @param options.scale - optional scale factor applied to all coordinates
 * @returns array of ShapeData objects ready for inclusion in a glyph
 */
export function importSVGOutline(
  svgString: string,
  options?: { scale?: number },
): ShapeData[] {
  const scale = options?.scale ?? 1;
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgString, 'image/svg+xml');

  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error(`SVG parse error: ${parseError.textContent}`);
  }

  const shapes: ShapeData[] = [];
  const svgEl = doc.querySelector('svg');

  if (!svgEl) {
    throw new Error('No <svg> element found in the input.');
  }

  // Process <path> elements
  const paths = svgEl.querySelectorAll('path');
  paths.forEach((pathEl, i) => {
    const d = pathEl.getAttribute('d');
    if (!d) return;
    const transform = parseTransform(pathEl.getAttribute('transform'));
    const pathShapes = parseSVGPathData(d, scale, transform);
    pathShapes.forEach((ps, j) => {
      ps.name = `Path ${i + 1}${pathShapes.length > 1 ? `.${j + 1}` : ''}`;
      shapes.push(ps);
    });
  });

  // Process <rect> elements
  const rects = svgEl.querySelectorAll('rect');
  rects.forEach((rectEl, i) => {
    const shape = parseRect(rectEl, scale);
    if (shape) {
      shape.name = `Rectangle ${i + 1}`;
      shapes.push(shape);
    }
  });

  // Process <circle> elements
  const circles = svgEl.querySelectorAll('circle');
  circles.forEach((circleEl, i) => {
    const shape = parseCircle(circleEl, scale, false);
    if (shape) {
      shape.name = `Circle ${i + 1}`;
      shapes.push(shape);
    }
  });

  // Process <ellipse> elements
  const ellipses = svgEl.querySelectorAll('ellipse');
  ellipses.forEach((ellipseEl, i) => {
    const shape = parseCircle(ellipseEl, scale, true);
    if (shape) {
      shape.name = `Ellipse ${i + 1}`;
      shapes.push(shape);
    }
  });

  // Process <polygon> elements
  const polygons = svgEl.querySelectorAll('polygon');
  polygons.forEach((polygonEl, i) => {
    const shape = parsePolygon(polygonEl, scale);
    if (shape) {
      shape.name = `Polygon ${i + 1}`;
      shapes.push(shape);
    }
  });

  // Process <polyline> elements (close them)
  const polylines = svgEl.querySelectorAll('polyline');
  polylines.forEach((polylineEl, i) => {
    const shape = parsePolygon(polylineEl, scale, true);
    if (shape) {
      shape.name = `Polyline ${i + 1}`;
      shapes.push(shape);
    }
  });

  return shapes;
}

// ---------------------------------------------------------------------------
// SVG path data parser – supports M, L, C, Q, Z (and lowercase variants)
// ---------------------------------------------------------------------------

function parseSVGPathData(
  d: string,
  scale: number,
  transform: Transform2D,
): ShapeData[] {
  const commands = tokenizePath(d);
  const shapes: ShapeData[] = [];
  let currentPath: PathPointData[] = [];
  let cursorX = 0;
  let cursorY = 0;
  let startX = 0;
  let startY = 0;
  let lastControlX = 0;
  let lastControlY = 0;
  let lastCommand = '';

  function flushPath(): void {
    if (currentPath.length > 0) {
      const pathData: PathData = {
        pathpoints: currentPath,
        winding: 0,
        maxes: { xmin: 0, xmax: 0, ymin: 0, ymax: 0 },
      };
      shapes.push({
        name: 'Shape',
        path: pathData,
        visible: true,
        xlock: false,
        ylock: false,
        wlock: false,
        hlock: false,
        ratiolock: false,
      });
      currentPath = [];
    }
  }

  function addPoint(
    px: number,
    py: number,
    h1x: number,
    h1y: number,
    h2x: number,
    h2y: number,
    useh1: boolean,
    useh2: boolean,
  ): void {
    const p = applyTransform({ x: px * scale, y: py * scale }, transform);
    const h1 = applyTransform({ x: h1x * scale, y: h1y * scale }, transform);
    const h2 = applyTransform({ x: h2x * scale, y: h2y * scale }, transform);

    currentPath.push({
      P: { x: p.x, y: p.y, xlock: false, ylock: false },
      H1: { x: h1.x, y: h1.y, xlock: false, ylock: false },
      H2: { x: h2.x, y: h2.y, xlock: false, ylock: false },
      type: 'corner',
      useh1,
      useh2,
    });
  }

  for (let i = 0; i < commands.length; i++) {
    const cmd = commands[i];
    const isRel = cmd.isRelative;
    const vals = cmd.values;

    switch (cmd.command) {
      case 'M': {
        if (currentPath.length > 0) flushPath();
        let mx = isRel ? cursorX + vals[0] : vals[0];
        let my = isRel ? cursorY + vals[1] : vals[1];
        cursorX = mx;
        cursorY = my;
        startX = mx;
        startY = my;
        lastControlX = mx;
        lastControlY = my;

        // Additional coordinate pairs after M are treated as L
        for (let j = 2; j < vals.length; j += 2) {
          const lx = isRel ? cursorX + vals[j] : vals[j];
          const ly = isRel ? cursorY + vals[j + 1] : vals[j + 1];
          addPoint(cursorX, cursorY, cursorX, cursorY, lx, ly, false, true);
          cursorX = lx;
          cursorY = ly;
        }
        break;
      }

      case 'L': {
        for (let j = 0; j < vals.length; j += 2) {
          const lx = isRel ? cursorX + vals[j] : vals[j];
          const ly = isRel ? cursorY + vals[j + 1] : vals[j + 1];
          addPoint(cursorX, cursorY, cursorX, cursorY, lx, ly, false, true);
          cursorX = lx;
          cursorY = ly;
          lastControlX = lx;
          lastControlY = ly;
        }
        break;
      }

      case 'H': {
        for (let j = 0; j < vals.length; j++) {
          const hx = isRel ? cursorX + vals[j] : vals[j];
          addPoint(cursorX, cursorY, cursorX, cursorY, hx, cursorY, false, true);
          cursorX = hx;
          lastControlX = hx;
          lastControlY = cursorY;
        }
        break;
      }

      case 'V': {
        for (let j = 0; j < vals.length; j++) {
          const vy = isRel ? cursorY + vals[j] : vals[j];
          addPoint(cursorX, cursorY, cursorX, cursorY, cursorX, vy, false, true);
          cursorY = vy;
          lastControlX = cursorX;
          lastControlY = vy;
        }
        break;
      }

      case 'C': {
        for (let j = 0; j < vals.length; j += 6) {
          const cp1x = isRel ? cursorX + vals[j] : vals[j];
          const cp1y = isRel ? cursorY + vals[j + 1] : vals[j + 1];
          const cp2x = isRel ? cursorX + vals[j + 2] : vals[j + 2];
          const cp2y = isRel ? cursorY + vals[j + 3] : vals[j + 3];
          const ex = isRel ? cursorX + vals[j + 4] : vals[j + 4];
          const ey = isRel ? cursorY + vals[j + 5] : vals[j + 5];

          addPoint(cursorX, cursorY, cp1x, cp1y, cp2x, cp2y, true, true);
          cursorX = ex;
          cursorY = ey;
          lastControlX = cp2x;
          lastControlY = cp2y;
        }
        break;
      }

      case 'S': {
        // Smooth cubic – reflect previous control point
        for (let j = 0; j < vals.length; j += 4) {
          const cp2x = isRel ? cursorX + vals[j] : vals[j];
          const cp2y = isRel ? cursorY + vals[j + 1] : vals[j + 1];
          const ex = isRel ? cursorX + vals[j + 2] : vals[j + 2];
          const ey = isRel ? cursorY + vals[j + 3] : vals[j + 3];

          const isPrevCubic = lastCommand === 'C' || lastCommand === 'S';
          const cp1x = isPrevCubic ? 2 * cursorX - lastControlX : cursorX;
          const cp1y = isPrevCubic ? 2 * cursorY - lastControlY : cursorY;

          addPoint(cursorX, cursorY, cp1x, cp1y, cp2x, cp2y, true, true);
          cursorX = ex;
          cursorY = ey;
          lastControlX = cp2x;
          lastControlY = cp2y;
        }
        break;
      }

      case 'Q': {
        for (let j = 0; j < vals.length; j += 4) {
          const cpx = isRel ? cursorX + vals[j] : vals[j];
          const cpy = isRel ? cursorY + vals[j + 1] : vals[j + 1];
          const ex = isRel ? cursorX + vals[j + 2] : vals[j + 2];
          const ey = isRel ? cursorY + vals[j + 3] : vals[j + 3];

          // Convert quadratic to cubic: cp1 = P + 2/3*(cp-P), cp2 = end + 2/3*(cp-end)
          const cp1x = cursorX + (2 / 3) * (cpx - cursorX);
          const cp1y = cursorY + (2 / 3) * (cpy - cursorY);
          const cp2x = ex + (2 / 3) * (cpx - ex);
          const cp2y = ey + (2 / 3) * (cpy - ey);

          addPoint(cursorX, cursorY, cp1x, cp1y, cp2x, cp2y, true, true);
          cursorX = ex;
          cursorY = ey;
          lastControlX = cpx;
          lastControlY = cpy;
        }
        break;
      }

      case 'T': {
        // Smooth quadratic – reflect previous control point
        for (let j = 0; j < vals.length; j += 2) {
          const ex = isRel ? cursorX + vals[j] : vals[j];
          const ey = isRel ? cursorY + vals[j + 1] : vals[j + 1];

          const isPrevQuad = lastCommand === 'Q' || lastCommand === 'T';
          const cpx = isPrevQuad ? 2 * cursorX - lastControlX : cursorX;
          const cpy = isPrevQuad ? 2 * cursorY - lastControlY : cursorY;

          const cp1x = cursorX + (2 / 3) * (cpx - cursorX);
          const cp1y = cursorY + (2 / 3) * (cpy - cursorY);
          const cp2x = ex + (2 / 3) * (cpx - ex);
          const cp2y = ey + (2 / 3) * (cpy - ey);

          addPoint(cursorX, cursorY, cp1x, cp1y, cp2x, cp2y, true, true);
          cursorX = ex;
          cursorY = ey;
          lastControlX = cpx;
          lastControlY = cpy;
        }
        break;
      }

      case 'A': {
        // Arc – approximate with cubic beziers
        for (let j = 0; j < vals.length; j += 7) {
          const rx = Math.abs(vals[j]);
          const ry = Math.abs(vals[j + 1]);
          const xRotation = vals[j + 2];
          const largeArc = vals[j + 3];
          const sweep = vals[j + 4];
          const ex = isRel ? cursorX + vals[j + 5] : vals[j + 5];
          const ey = isRel ? cursorY + vals[j + 6] : vals[j + 6];

          const arcCurves = approximateArc(
            cursorX, cursorY, ex, ey,
            rx, ry, xRotation, largeArc, sweep,
          );
          for (const ac of arcCurves) {
            addPoint(ac.p0x, ac.p0y, ac.p1x, ac.p1y, ac.p2x, ac.p2y, true, true);
          }
          cursorX = ex;
          cursorY = ey;
          lastControlX = ex;
          lastControlY = ey;
        }
        break;
      }

      case 'Z': {
        if (currentPath.length > 0) {
          // Close the path by connecting back to start
          const first = currentPath[0];
          if (cursorX !== first.P.x || cursorY !== first.P.y) {
            addPoint(cursorX, cursorY, cursorX, cursorY, first.P.x, first.P.y, false, true);
          }
          cursorX = startX;
          cursorY = startY;
          lastControlX = startX;
          lastControlY = startY;
        }
        flushPath();
        break;
      }
    }

    lastCommand = cmd.command;
  }

  flushPath();
  return shapes;
}

// ---------------------------------------------------------------------------
// Tokenizer
// ---------------------------------------------------------------------------

interface PathCommand {
  command: string;
  isRelative: boolean;
  values: number[];
}

function tokenizePath(d: string): PathCommand[] {
  const commands: PathCommand[] = [];
  // Match command letter followed by its numbers
  const regex = /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(d)) !== null) {
    const letter = match[1];
    const isRelative = letter === letter.toLowerCase() && letter !== 'z';
    const nums = match[2].trim()
      ? match[2].trim().split(/[\s,]+/).map(Number)
      : [];

    commands.push({
      command: letter.toUpperCase(),
      isRelative,
      values: nums,
    });
  }

  return commands;
}

// ---------------------------------------------------------------------------
// Arc approximation (SVG arcs → cubic beziers)
// ---------------------------------------------------------------------------

interface CubicArc {
  p0x: number; p0y: number;
  p1x: number; p1y: number;
  p2x: number; p2y: number;
  p3x: number; p3y: number;
}

function approximateArc(
  x1: number, y1: number,
  x2: number, y2: number,
  rx: number, ry: number,
  xRotation: number,
  largeArc: number,
  sweep: number,
): CubicArc[] {
  if (rx === 0 || ry === 0) {
    return [{ p0x: x1, p0y: y1, p1x: x1, p1y: y1, p2x: x2, p2y: y2, p3x: x2, p3y: y2 }];
  }

  const phi = (xRotation * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cosPhi * dx + sinPhi * dy;
  const y1p = -sinPhi * dx + cosPhi * dy;

  let rxSq = rx * rx;
  let rySq = ry * ry;
  const x1pSq = x1p * x1p;
  const y1pSq = y1p * y1p;

  // Correct radii
  const lambda = x1pSq / rxSq + y1pSq / rySq;
  if (lambda > 1) {
    const sqrtLambda = Math.sqrt(lambda);
    rx *= sqrtLambda;
    ry *= sqrtLambda;
    rxSq = rx * rx;
    rySq = ry * ry;
  }

  let num =
    Math.max(0, rxSq * rySq - rxSq * y1pSq - rySq * x1pSq) /
    (rxSq * y1pSq + rySq * x1pSq);
  num = num < 0 ? 0 : num;
  const coef = (largeArc === sweep ? -1 : 1) * Math.sqrt(num);

  const cxp = (coef * rx * y1p) / ry;
  const cyp = -(coef * ry * x1p) / rx;

  const cxr = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cyr = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

  const thetaX = (x1p - cxp) / rx;
  const thetaY = (y1p - cyp) / ry;
  const theta1 = normalizeAngle(Math.atan2(thetaY, thetaX));

  let dtheta = (x1p - cxp) * (-y1p - cyp) - (y1p - cyp) * (x1p - cxp);
  dtheta /= Math.sqrt((x1p - cxp) ** 2 + (y1p - cyp) ** 2);
  dtheta = Math.acos(Math.min(1, Math.max(-1, dtheta)));

  if (!sweep && dtheta > 0) dtheta -= 2 * Math.PI;
  if (sweep && dtheta < 0) dtheta += 2 * Math.PI;

  // Split into segments (max π/2 per segment)
  const segments = Math.ceil(Math.abs(dtheta) / (Math.PI / 2));
  const delta = dtheta / segments;
  const curves: CubicArc[] = [];

  let t = theta1;
  let cosT = Math.cos(t);
  let sinT = Math.sin(t);
  let px = cosPhi * rx * cosT - sinPhi * ry * sinT + cxr;
  let py = sinPhi * rx * cosT + cosPhi * ry * sinT + cyr;

  for (let i = 0; i < segments; i++) {
    const alpha = (4 / 3) * Math.tan(delta / 4);
    const dt = delta;

    const t2 = t + dt;
    const cosT2 = Math.cos(t2);
    const sinT2 = Math.sin(t2);

    const p1x = px - alpha * (cosPhi * rx * sinT + sinPhi * ry * cosT);
    const p1y = py - alpha * (sinPhi * rx * sinT - cosPhi * ry * cosT);

    const p3x = cosPhi * rx * cosT2 - sinPhi * ry * sinT2 + cxr;
    const p3y = sinPhi * rx * cosT2 + cosPhi * ry * sinT2 + cyr;

    const p2x = p3x + alpha * (cosPhi * rx * sinT2 + sinPhi * ry * cosT2);
    const p2y = p3y + alpha * (sinPhi * rx * sinT2 - cosPhi * ry * cosT2);

    curves.push({ p0x: px, p0y: py, p1x, p1y, p2x, p2y, p3x, p3y });

    t = t2;
    cosT = cosT2;
    sinT = sinT2;
    px = p3x;
    py = p3y;
  }

  return curves;
}

function normalizeAngle(a: number): number {
  while (a < -Math.PI) a += 2 * Math.PI;
  while (a > Math.PI) a -= 2 * Math.PI;
  return a;
}

// ---------------------------------------------------------------------------
// Transform parsing
// ---------------------------------------------------------------------------

interface Transform2D {
  a: number; b: number;
  c: number; d: number;
  e: number; f: number;
}

const IDENTITY: Transform2D = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

function parseTransform(raw: string | null): Transform2D {
  if (!raw) return IDENTITY;

  let result = { ...IDENTITY };
  const regex = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
  let m: RegExpExecArray | null;

  while ((m = regex.exec(raw)) !== null) {
    const type = m[1];
    const args = m[2].split(/[\s,]+/).map(Number);

    let t: Transform2D;
    switch (type) {
      case 'matrix':
        t = { a: args[0], b: args[1], c: args[2], d: args[3], e: args[4], f: args[5] };
        break;
      case 'translate':
        t = { a: 1, b: 0, c: 0, d: 1, e: args[0], f: args[1] || 0 };
        break;
      case 'scale': {
        const sx = args[0];
        const sy = args.length > 1 ? args[1] : sx;
        t = { a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 };
        break;
      }
      case 'rotate': {
        const angle = (args[0] * Math.PI) / 180;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        if (args.length === 3) {
          const cx = args[1], cy = args[2];
          t = multiply(
            { a: 1, b: 0, c: 0, d: 1, e: cx, f: cy },
            multiply({ a: cos, b: sin, c: -sin, d: cos, e: 0, f: 0 }, { a: 1, b: 0, c: 0, d: 1, e: -cx, f: -cy }),
          );
        } else {
          t = { a: cos, b: sin, c: -sin, d: cos, e: 0, f: 0 };
        }
        break;
      }
      case 'skewX':
        t = { a: 1, b: 0, c: Math.tan((args[0] * Math.PI) / 180), d: 1, e: 0, f: 0 };
        break;
      case 'skewY':
        t = { a: 1, b: Math.tan((args[0] * Math.PI) / 180), c: 0, d: 1, e: 0, f: 0 };
        break;
      default:
        continue;
    }

    result = multiply(result, t);
  }

  return result;
}

function multiply(a: Transform2D, b: Transform2D): Transform2D {
  return {
    a: a.a * b.a + a.c * b.b,
    b: a.b * b.a + a.d * b.b,
    c: a.a * b.c + a.c * b.d,
    d: a.b * b.c + a.d * b.d,
    e: a.a * b.e + a.c * b.f + a.e,
    f: a.b * b.e + a.d * b.f + a.f,
  };
}

function applyTransform(p: { x: number; y: number }, t: Transform2D): { x: number; y: number } {
  return {
    x: t.a * p.x + t.c * p.y + t.e,
    y: t.b * p.x + t.d * p.y + t.f,
  };
}

// ---------------------------------------------------------------------------
// Shape parsers for non-path elements
// ---------------------------------------------------------------------------

function parseRect(el: SVGRectElement, scale: number): ShapeData | null {
  const x = parseFloat(el.getAttribute('x') || '0');
  const y = parseFloat(el.getAttribute('y') || '0');
  const w = parseFloat(el.getAttribute('width') || '0');
  const h = parseFloat(el.getAttribute('height') || '0');
  if (w <= 0 || h <= 0) return null;

  const rx = parseFloat(el.getAttribute('rx') || '0') || parseFloat(el.getAttribute('ry') || '0');
  const ry = parseFloat(el.getAttribute('ry') || '0') || rx;
  const transform = parseTransform(el.getAttribute('transform'));

  if (rx > 0 || ry > 0) {
    return roundedRectToShape(x, y, w, h, Math.min(rx, w / 2), Math.min(ry, h / 2), scale, transform);
  }

  return rectToShape(x, y, w, h, scale, transform);
}

function rectToShape(x: number, y: number, w: number, h: number, scale: number, t: Transform2D): ShapeData {
  const corners = [
    applyTransform({ x: x * scale, y: y * scale }, t),
    applyTransform({ x: (x + w) * scale, y: y * scale }, t),
    applyTransform({ x: (x + w) * scale, y: (y + h) * scale }, t),
    applyTransform({ x: x * scale, y: (y + h) * scale }, t),
  ];

  return makeRectShape(corners);
}

function roundedRectToShape(
  x: number, y: number, w: number, h: number,
  rx: number, ry: number, scale: number, t: Transform2D,
): ShapeData {
  const k = 0.5522847498; // 4/3 * tan(π/8)
  const pathpoints: PathPointData[] = [];

  function addRoundedCorner(cx: number, cy: number, cornerX: number, cornerY: number, signX: number, signY: number) {
    const cpx1 = applyTransform({ x: (cx + signX * rx * k) * scale, y: cy * scale }, t);
    const cpx2 = applyTransform({ x: cornerX * scale, y: (cornerY - signY * ry * k) * scale }, t);
    const pt = applyTransform({ x: cornerX * scale, y: cornerY * scale }, t);

    pathpoints.push({
      P: { x: pt.x, y: pt.y, xlock: false, ylock: false },
      H1: { x: cpx2.x, y: cpx2.y, xlock: false, ylock: false },
      H2: { x: cpx1.x, y: cpx1.y, xlock: false, ylock: false },
      type: 'corner',
      useh1: true,
      useh2: true,
    });
  }

  // Top-right
  addRoundedCorner(x + w - rx, y, x + w, y, 1, -1);
  // Bottom-right
  addRoundedCorner(x + w, y + h - ry, x + w, y + h, 1, 1);
  // Bottom-left
  addRoundedCorner(x + rx, y + h, x, y + h, -1, 1);
  // Top-left
  addRoundedCorner(x, y + ry, x, y, -1, -1);

  return {
    name: 'Shape',
    path: { pathpoints, winding: 0, maxes: { xmin: 0, xmax: 0, ymin: 0, ymax: 0 } },
    visible: true,
    xlock: false,
    ylock: false,
    wlock: false,
    hlock: false,
    ratiolock: false,
  };
}

function makeRectShape(corners: { x: number; y: number }[]): ShapeData {
  const q = 0.25; // handle length as fraction of side
  const pathpoints: PathPointData[] = corners.map((c, i) => {
    const next = corners[(i + 1) % corners.length];
    const prev = corners[(i + 3) % corners.length];
    const h1x = c.x + (prev.x - c.x) * q;
    const h1y = c.y + (prev.y - c.y) * q;
    const h2x = c.x + (next.x - c.x) * q;
    const h2y = c.y + (next.y - c.y) * q;
    return {
      P: { x: c.x, y: c.y, xlock: false, ylock: false },
      H1: { x: h1x, y: h1y, xlock: false, ylock: false },
      H2: { x: h2x, y: h2y, xlock: false, ylock: false },
      type: 'corner' as const,
      useh1: true,
      useh2: true,
    };
  });

  return {
    name: 'Shape',
    path: { pathpoints, winding: 0, maxes: { xmin: 0, xmax: 0, ymin: 0, ymax: 0 } },
    visible: true,
    xlock: false,
    ylock: false,
    wlock: false,
    hlock: false,
    ratiolock: false,
  };
}

function parseCircle(el: SVGCircleElement | SVGEllipseElement, scale: number, isEllipse: boolean): ShapeData | null {
  const cx = parseFloat(el.getAttribute('cx') || '0');
  const cy = parseFloat(el.getAttribute('cy') || '0');
  const rx = isEllipse ? parseFloat(el.getAttribute('rx') || '0') : parseFloat(el.getAttribute('r') || '0');
  const ry = isEllipse ? parseFloat(el.getAttribute('ry') || '0') : rx;
  if (rx <= 0 || ry <= 0) return null;

  const transform = parseTransform(el.getAttribute('transform'));
  const k = 0.5522847498;

  const top = applyTransform({ x: cx * scale, y: (cy - ry) * scale }, transform);
  const right = applyTransform({ x: (cx + rx) * scale, y: cy * scale }, transform);
  const bottom = applyTransform({ x: cx * scale, y: (cy + ry) * scale }, transform);
  const left = applyTransform({ x: (cx - rx) * scale, y: cy * scale }, transform);

  const pathpoints: PathPointData[] = [
    {
      P: { x: right.x, y: right.y, xlock: false, ylock: false },
      H1: { x: right.x, y: right.y + ry * k * scale, xlock: false, ylock: false },
      H2: { x: right.x, y: right.y - ry * k * scale, xlock: false, ylock: false },
      type: 'symmetric',
      useh1: true,
      useh2: true,
    },
    {
      P: { x: bottom.x, y: bottom.y, xlock: false, ylock: false },
      H1: { x: bottom.x - rx * k * scale, y: bottom.y, xlock: false, ylock: false },
      H2: { x: bottom.x + rx * k * scale, y: bottom.y, xlock: false, ylock: false },
      type: 'symmetric',
      useh1: true,
      useh2: true,
    },
    {
      P: { x: left.x, y: left.y, xlock: false, ylock: false },
      H1: { x: left.x, y: left.y - ry * k * scale, xlock: false, ylock: false },
      H2: { x: left.x, y: left.y + ry * k * scale, xlock: false, ylock: false },
      type: 'symmetric',
      useh1: true,
      useh2: true,
    },
    {
      P: { x: top.x, y: top.y, xlock: false, ylock: false },
      H1: { x: top.x + rx * k * scale, y: top.y, xlock: false, ylock: false },
      H2: { x: top.x - rx * k * scale, y: top.y, xlock: false, ylock: false },
      type: 'symmetric',
      useh1: true,
      useh2: true,
    },
  ];

  return {
    name: 'Shape',
    path: { pathpoints, winding: 0, maxes: { xmin: 0, xmax: 0, ymin: 0, ymax: 0 } },
    visible: true,
    xlock: false,
    ylock: false,
    wlock: false,
    hlock: false,
    ratiolock: false,
  };
}

function parsePolygon(el: SVGPolylineElement | SVGPolygonElement, scale: number, close?: boolean): ShapeData | null {
  const pointsStr = el.getAttribute('points');
  if (!pointsStr) return null;

  const coords = pointsStr.trim().split(/[\s,]+/).map(Number);
  if (coords.length < 4) return null;

  const transform = parseTransform(el.getAttribute('transform'));
  const pathpoints: PathPointData[] = [];

  for (let i = 0; i < coords.length; i += 2) {
    const p = applyTransform({ x: coords[i] * scale, y: coords[i + 1] * scale }, transform);
    const nextIdx = ((i + 2) % coords.length);
    const nextP = applyTransform({ x: coords[nextIdx] * scale, y: coords[nextIdx + 1] * scale }, transform);

    pathpoints.push({
      P: { x: p.x, y: p.y, xlock: false, ylock: false },
      H1: { x: p.x, y: p.y, xlock: false, ylock: false },
      H2: { x: nextP.x, y: nextP.y, xlock: false, ylock: false },
      type: 'corner',
      useh1: false,
      useh2: true,
    });
  }

  return {
    name: 'Shape',
    path: { pathpoints, winding: 0, maxes: { xmin: 0, xmax: 0, ymin: 0, ymax: 0 } },
    visible: true,
    xlock: false,
    ylock: false,
    wlock: false,
    hlock: false,
    ratiolock: false,
  };
}
