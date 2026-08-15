import { useProjectStore } from '../stores/project-store';
import { useUIStore } from '../stores/ui-store';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { ScrollArea } from '../components/ui/scroll-area';
import type { ProjectSettings, ProjectMetadata } from '../engine/types';

export default function FontSettings() {
  const project = useProjectStore((s) => s.project);
  const updateProjectSettings = useProjectStore((s) => s.updateProjectSettings);
  const updateMetadata = useProjectStore((s) => s.updateMetadata);
  const showToast = useUIStore((s) => s.showToast);

  const settings = project?.projectsettings;
  const metadata = project?.metadata;

  if (!settings || !metadata) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-500">
        No project loaded
      </div>
    );
  }

  const handleSettingsChange = (field: keyof ProjectSettings, value: string | number) => {
    updateProjectSettings({ [field]: value });
  };

  const handleMetadataChange = (field: keyof ProjectMetadata, value: string) => {
    updateMetadata({ [field]: value });
  };

  const handleSave = () => {
    showToast('Font settings saved');
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Font Settings</h2>
          <p className="text-sm text-slate-500">Configure font metadata and metrics</p>
        </div>
        <Button size="sm" onClick={handleSave}>Save Changes</Button>
      </div>

      <ScrollArea className="flex-1 p-6">
        <div className="max-w-3xl space-y-6">
          {/* Font Identity */}
          <Card className="p-6 space-y-4">
            <h3 className="font-medium text-slate-900 dark:text-white">Font Identity</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Font Family</Label>
                <Input
                  value={settings.name}
                  onChange={(e) => handleSettingsChange('name', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Style</Label>
                <Input
                  value={metadata.version || 'Regular'}
                  onChange={(e) => handleMetadataChange('version', e.target.value)}
                  placeholder="Regular"
                />
              </div>
              <div className="space-y-2">
                <Label>Designer</Label>
                <Input
                  value={metadata.designer}
                  onChange={(e) => handleMetadataChange('designer', e.target.value)}
                  placeholder="Designer name"
                />
              </div>
              <div className="space-y-2">
                <Label>Manufacturer / Foundry</Label>
                <Input
                  value={metadata.foundry}
                  onChange={(e) => handleMetadataChange('foundry', e.target.value)}
                  placeholder="Foundry name"
                />
              </div>
              <div className="space-y-2">
                <Label>License</Label>
                <Input
                  value={metadata.license}
                  onChange={(e) => handleMetadataChange('license', e.target.value)}
                  placeholder="OFL, Apache, etc."
                />
              </div>
              <div className="space-y-2">
                <Label>Copyright</Label>
                <Input
                  value={metadata.copyright}
                  onChange={(e) => handleMetadataChange('copyright', e.target.value)}
                  placeholder="(c) 2026"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={metadata.description}
                onChange={(e) => handleMetadataChange('description', e.target.value)}
                placeholder="A brief description of the font"
              />
            </div>
          </Card>

          {/* Font Metrics */}
          <Card className="p-6 space-y-4">
            <h3 className="font-medium text-slate-900 dark:text-white">Font Metrics</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Units Per Em (UPM)</Label>
                <Input
                  type="number"
                  value={settings.upm}
                  onChange={(e) => handleSettingsChange('upm', parseInt(e.target.value) || 1000)}
                />
              </div>
              <div className="space-y-2">
                <Label>Ascender</Label>
                <Input
                  type="number"
                  value={settings.ascender}
                  onChange={(e) => handleSettingsChange('ascender', parseInt(e.target.value) || 700)}
                />
              </div>
              <div className="space-y-2">
                <Label>Descender</Label>
                <Input
                  type="number"
                  value={settings.descender}
                  onChange={(e) => handleSettingsChange('descender', parseInt(e.target.value) || -300)}
                />
              </div>
              <div className="space-y-2">
                <Label>Cap Height</Label>
                <Input
                  type="number"
                  value={settings.capheight}
                  onChange={(e) => handleSettingsChange('capheight', parseInt(e.target.value) || 675)}
                />
              </div>
              <div className="space-y-2">
                <Label>x-Height</Label>
                <Input
                  type="number"
                  value={settings.xheight}
                  onChange={(e) => handleSettingsChange('xheight', parseInt(e.target.value) || 400)}
                />
              </div>
              <div className="space-y-2">
                <Label>Line Gap</Label>
                <Input
                  type="number"
                  value={settings.linegap}
                  onChange={(e) => handleSettingsChange('linegap', parseInt(e.target.value) || 250)}
                />
              </div>
              <div className="space-y-2">
                <Label>Italic Angle</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={settings.italicangle}
                  onChange={(e) => handleSettingsChange('italicangle', parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label>Overshoot</Label>
                <Input
                  type="number"
                  value={settings.overshoot}
                  onChange={(e) => handleSettingsChange('overshoot', parseInt(e.target.value) || 10)}
                />
              </div>
              <div className="space-y-2">
                <Label>Grid Divisions</Label>
                <Input
                  type="number"
                  value={settings.griddivisions}
                  onChange={(e) => handleSettingsChange('griddivisions', parseInt(e.target.value) || 10)}
                />
              </div>
            </div>
          </Card>

          {/* Default Bearings */}
          <Card className="p-6 space-y-4">
            <h3 className="font-medium text-slate-900 dark:text-white">Default Side Bearings</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Default LSB</Label>
                <Input
                  type="number"
                  value={settings.defaultlsb}
                  onChange={(e) => handleSettingsChange('defaultlsb', parseInt(e.target.value) || 20)}
                />
              </div>
              <div className="space-y-2">
                <Label>Default RSB</Label>
                <Input
                  type="number"
                  value={settings.defaultrsb}
                  onChange={(e) => handleSettingsChange('defaultrsb', parseInt(e.target.value) || 20)}
                />
              </div>
            </div>
          </Card>
        </div>
      </ScrollArea>
    </div>
  );
}
