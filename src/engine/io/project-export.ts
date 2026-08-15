// ---------------------------------------------------------------------------
// Font Studio – Glyphr project file exporter
// ---------------------------------------------------------------------------

import type { GlyphrProjectData } from '../types';

/**
 * Serialize a GlyphrProjectData to a JSON string suitable for
 * saving as a .glyphr / .txt project file.
 *
 * @param project - the complete project data
 * @param pretty  - if true, output indented JSON (default true)
 * @returns JSON string
 */
export function exportGlyphrProject(
  project: GlyphrProjectData,
  pretty: boolean = true,
): string {
  const cleaned = cloneForSave(project);
  return pretty ? JSON.stringify(cleaned, null, 2) : JSON.stringify(cleaned);
}

/**
 * Trigger a browser download of the project as a .txt file.
 */
export function downloadGlyphrProject(project: GlyphrProjectData): void {
  const json = exportGlyphrProject(project, project.projectsettings.formatsavefile !== false);
  const ps = project.projectsettings;
  const dateStamp = genDateStamp();
  const filename = `${ps.name || 'Untitled'} - Font Studio Project - ${dateStamp}.txt`;

  const blob = new Blob([json], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Deep clone for save (skip parentpath, caches, etc.)
// ---------------------------------------------------------------------------

function cloneForSave(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(cloneForSave);

  // Handle class instances with clone() method
  if (typeof obj.clone === 'function' && obj.objtype) {
    return cloneForSave(obj.clone());
  }

  const skipKeys = new Set(['parentpath', 'cache', '_cache']);
  const result: Record<string, any> = {};

  for (const key of Object.keys(obj)) {
    if (skipKeys.has(key)) continue;
    result[key] = cloneForSave(obj[key]);
  }

  return result;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function genDateStamp(): string {
  const d = new Date();
  const yr = d.getFullYear();
  const mo = d.getMonth() + 1;
  const day = d.getDate();
  const hr = d.getHours();
  const min = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
  const sec = (d.getSeconds() < 10 ? '0' : '') + d.getSeconds();
  return `${yr}.${mo}.${day}-${hr}.${min}.${sec}`;
}
