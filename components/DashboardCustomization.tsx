import React from 'react';
import { Settings, Eye, EyeOff, GripVertical, X, RotateCcw } from 'lucide-react';

export interface DashboardSettings {
  showQuickStats: boolean;
  showComparison: boolean;
  showPieChart: boolean;
  showCategories: boolean;
  showAlerts: boolean;
  widgetOrder: string[];
}

export const DEFAULT_SETTINGS: DashboardSettings = {
  showQuickStats: true,
  showComparison: true,
  showPieChart: true,
  showCategories: true,
  showAlerts: true,
  widgetOrder: ['alerts', 'summary', 'quickStats', 'comparison', 'pieChart', 'categories'],
};

interface DashboardCustomizationProps {
  isOpen: boolean;
  onClose: () => void;
  settings: DashboardSettings;
  onSettingsChange: (settings: DashboardSettings) => void;
}

const WIDGET_LABELS: Record<string, string> = {
  alerts: 'Uyarılar & Bildirimler',
  summary: 'Özet Kartlar',
  quickStats: 'Hızlı İstatistikler',
  comparison: 'Karşılaştırma Grafiği',
  pieChart: 'Kategori Pasta Grafiği',
  categories: 'Kategori Listesi',
};

export const DashboardCustomization: React.FC<DashboardCustomizationProps> = ({
  isOpen,
  onClose,
  settings,
  onSettingsChange,
}) => {
  if (!isOpen) return null;

  const toggleWidget = (key: keyof DashboardSettings) => {
    if (typeof settings[key] === 'boolean') {
      onSettingsChange({
        ...settings,
        [key]: !settings[key],
      });
    }
  };

  const moveWidget = (widgetId: string, direction: 'up' | 'down') => {
    const currentIndex = settings.widgetOrder.indexOf(widgetId);
    if (currentIndex === -1) return;

    const newOrder = [...settings.widgetOrder];
    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

    if (newIndex < 0 || newIndex >= newOrder.length) return;

    [newOrder[currentIndex], newOrder[newIndex]] = [newOrder[newIndex], newOrder[currentIndex]];

    onSettingsChange({
      ...settings,
      widgetOrder: newOrder,
    });
  };

  const resetToDefault = () => {
    onSettingsChange(DEFAULT_SETTINGS);
  };

  const widgetToggles = [
    { key: 'showAlerts', label: 'Uyarılar & Bildirimler', widgetId: 'alerts' },
    { key: 'showQuickStats', label: 'Hızlı İstatistikler', widgetId: 'quickStats' },
    { key: 'showComparison', label: 'Karşılaştırma Grafiği', widgetId: 'comparison' },
    { key: 'showPieChart', label: 'Kategori Pasta Grafiği', widgetId: 'pieChart' },
    { key: 'showCategories', label: 'Kategori Listesi', widgetId: 'categories' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] overflow-hidden border border-white/20 dark:border-white/10">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-500" />
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">Dashboard Ayarları</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-slate-500 dark:text-zinc-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto max-h-[60vh]">
          {/* Widget Visibility */}
          <div className="mb-6">
            <h3 className="text-sm font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider mb-3">
              Widget Görünürlüğü
            </h3>
            <div className="space-y-2">
              {widgetToggles.map(({ key, label }) => (
                <div
                  key={key}
                  className="flex items-center justify-between p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-xl"
                >
                  <span className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                    {label}
                  </span>
                  <button
                    onClick={() => toggleWidget(key as keyof DashboardSettings)}
                    className={`p-2 rounded-lg transition-all ${
                      settings[key as keyof DashboardSettings]
                        ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                        : 'bg-slate-200 dark:bg-zinc-700 text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    {settings[key as keyof DashboardSettings] ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <EyeOff className="w-4 h-4" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Widget Order */}
          <div className="mb-6">
            <h3 className="text-sm font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider mb-3">
              Widget Sıralaması
            </h3>
            <div className="space-y-2">
              {settings.widgetOrder.map((widgetId, index) => (
                <div
                  key={widgetId}
                  className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-xl"
                >
                  <GripVertical className="w-4 h-4 text-slate-400 dark:text-zinc-600" />
                  <span className="flex-1 text-sm font-medium text-slate-700 dark:text-zinc-300">
                    {WIDGET_LABELS[widgetId] || widgetId}
                  </span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => moveWidget(widgetId, 'up')}
                      disabled={index === 0}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <span className="text-xs">▲</span>
                    </button>
                    <button
                      onClick={() => moveWidget(widgetId, 'down')}
                      disabled={index === settings.widgetOrder.length - 1}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <span className="text-xs">▼</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-zinc-800">
          <button
            onClick={resetToDefault}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-medium rounded-xl transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Varsayılana Sıfırla
          </button>
        </div>
      </div>
    </div>
  );
};
