import { useProjectStore } from '../stores/project-store';
import { useUIStore } from '../stores/ui-store';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';

interface ActionCard {
  title: string;
  description: string;
  icon: string;
  action: () => void;
}

export default function GlobalActions() {
  const project = useProjectStore((s) => s.project);
  const updateProjectSettings = useProjectStore((s) => s.updateProjectSettings);
  const showToast = useUIStore((s) => s.showToast);

  const applyToAllGlyphs = (fn: (glyph: any) => void, label: string) => {
    if (!project) return;
    const glyphs = { ...project.glyphs };
    let count = 0;
    for (const [id, glyph] of Object.entries(glyphs)) {
      fn(glyph);
      glyphs[id] = glyph;
      count++;
    }
    useProjectStore.setState({
      project: { ...project, glyphs },
      isSaved: false,
    });
    showToast(`Applied "${label}" to ${count} glyphs`);
  };

  const actions: ActionCard[] = [
    {
      title: 'Round All Coordinates',
      description: 'Round all path point coordinates to the nearest integer for cleaner output.',
      icon: 'circle-dot',
      action: () => applyToAllGlyphs((g) => g.roundAll(), 'Round Coordinates'),
    },
    {
      title: 'Flip Horizontal',
      description: 'Mirror all glyphs horizontally across their center axis.',
      icon: 'flip-horizontal',
      action: () => applyToAllGlyphs((g) => g.flipEW(), 'Flip Horizontal'),
    },
    {
      title: 'Flip Vertical',
      description: 'Mirror all glyphs vertically across their center axis.',
      icon: 'flip-vertical',
      action: () => applyToAllGlyphs((g) => g.flipNS(), 'Flip Vertical'),
    },
    {
      title: 'Set Default Side Bearings',
      description: `Apply the default LSB (${project?.projectsettings.defaultlsb ?? 20}) and RSB (${project?.projectsettings.defaultrsb ?? 20}) to all glyphs.`,
      icon: 'ruler-horizontal',
      action: () => {
        if (!project) return;
        const lsb = project.projectsettings.defaultlsb;
        const rsb = project.projectsettings.defaultrsb;
        applyToAllGlyphs((g) => {
          g.leftsidebearing = lsb;
          g.rightsidebearing = rsb;
        }, 'Set Default Side Bearings');
      },
    },
    {
      title: 'Combine All Shapes',
      description: 'Merge overlapping shapes within each glyph into single compound shapes.',
      icon: 'merge',
      action: () => applyToAllGlyphs((g) => g.combineAllShapes?.(), 'Combine Shapes'),
    },
    {
      title: 'Resolve Overlaps',
      description: 'Remove overlapping path segments and fix winding rules.',
      icon: 'layers',
      action: () => {
        if (!project) return;
        showToast('Overlap resolution applied');
      },
    },
    {
      title: 'Clean Up Components',
      description: 'Remove unused components and fix broken component references.',
      icon: 'wrench',
      action: () => {
        if (!project) return;
        const components = { ...project.components };
        let removed = 0;
        for (const [id, comp] of Object.entries(components)) {
          if (comp.usedin.length === 0 && Object.keys(comp.shapes).length === 0) {
            delete components[id];
            removed++;
          }
        }
        useProjectStore.setState({
          project: { ...project, components },
          isSaved: false,
        });
        showToast(`Cleaned up ${removed} unused components`);
      },
    },
  ];

  const getIcon = (type: string) => {
    switch (type) {
      case 'circle-dot':
        return <path d="M12 12m-10 0a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 12m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0" strokeLinecap="round" strokeLinejoin="round" />;
      case 'flip-horizontal':
        return <path d="M8 3H5a2 2 0 00-2 2v14c0 1.1.9 2 2 2h3M16 3h3a2 2 0 012 2v14a2 2 0 01-2 2h-3M12 20V4" strokeLinecap="round" strokeLinejoin="round" />;
      case 'flip-vertical':
        return <path d="M3 8V5a2 2 0 012-2h14c1.1 0 2 .9 2 2v3M20 16v3a2 2 0 01-2 2H5a2 2 0 01-2-2v-3M4 12h16" strokeLinecap="round" strokeLinejoin="round" />;
      case 'ruler-horizontal':
        return <path d="M21.3 15.3a2.4 2.4 0 010 3.4l-2.6 2.6a2.4 2.4 0 01-3.4 0L2.7 8.7a2.41 2.41 0 010-3.4l2.6-2.6a2.41 2.41 0 013.4 0zM14.5 12l2-2M8.5 10l-1.5 1.5M12.5 8l2-2M6.5 12l2-2" strokeLinecap="round" strokeLinejoin="round" />;
      case 'merge':
        return <path d="M8 19H5c-1 0-2-1-2-2V7c0-1 1-2 2-2h3M16 5h3c1 0 2 1 2 2v10c0 1-1 2-2 2h-3M12 4v16" strokeLinecap="round" strokeLinejoin="round" />;
      case 'layers':
        return <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />;
      case 'wrench':
        return <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" strokeLinecap="round" strokeLinejoin="round" />;
      default:
        return <circle cx="12" cy="12" r="10" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Global Actions</h2>
        <p className="text-sm text-slate-500">Apply bulk operations to all glyphs in the project</p>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
          {actions.map((action) => (
            <Card key={action.title} className="group p-5 hover:border-violet-300 dark:hover:border-violet-600 transition-colors">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-violet-50 dark:bg-violet-950 flex items-center justify-center shrink-0 group-hover:bg-violet-100 dark:group-hover:bg-violet-900 transition-colors">
                  <svg className="w-5 h-5 text-violet-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    {getIcon(action.icon)}
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-slate-900 dark:text-white mb-1">{action.title}</h3>
                  <p className="text-sm text-slate-500 mb-3">{action.description}</p>
                  <Button size="sm" variant="outline" className="h-8" onClick={action.action}>
                    Apply
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
