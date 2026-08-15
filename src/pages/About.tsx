import { Card } from '../components/ui/card';

export default function About() {
  return (
    <div className="flex-1 flex items-center justify-center p-8 bg-slate-50 dark:bg-slate-950">
      <Card className="w-full max-w-lg p-8 space-y-6">
        {/* Logo */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-500/25 mb-4">
            <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 7V4h16v3M9 20h6M12 4v16" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Font Studio</h1>
          <p className="text-sm text-slate-500 mt-1">Version 2.0</p>
        </div>

        {/* Description */}
        <p className="text-sm text-slate-600 dark:text-slate-400 text-center leading-relaxed">
          A modern, open-source font editor for designing typefaces. Create, edit, and export
          professional-quality OpenType fonts with an intuitive interface.
        </p>

        {/* Credits */}
        <div className="space-y-3">
          <h3 className="font-medium text-slate-900 dark:text-white text-sm">Credits</h3>
          <div className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
            <p>Based on <span className="font-medium text-slate-700 dark:text-slate-300">Glyphr Studio</span> by Matthew LaGrandeur</p>
            <p>Built with React, TypeScript, Zustand, and Tailwind CSS</p>
          </div>
        </div>

        {/* License */}
        <div className="space-y-3">
          <h3 className="font-medium text-slate-900 dark:text-white text-sm">License</h3>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 text-sm text-slate-600 dark:text-slate-400">
            <p className="font-medium text-slate-700 dark:text-slate-300 mb-1">GNU General Public License v3.0</p>
            <p>This software is free software; you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation.</p>
          </div>
        </div>

        {/* Links */}
        <div className="flex gap-3 justify-center">
          <a
            href="https://github.com/glyphr-studio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
            </svg>
            Repository
          </a>
        </div>

        <p className="text-xs text-slate-400 text-center">
          Built with care for the type design community
        </p>
      </Card>
    </div>
  );
}
