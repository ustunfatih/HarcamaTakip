import React from 'react';
import { Settings, Eye, EyeOff, GripVertical, X, RotateCcw } from 'lucide-react';

/**
 * DashboardCustomization - iOS Design System
 *
 * Design principles applied:
 * - iOS Settings Style: Toggle switches, grouped sections
 * - Fitts's Law: 44pt minimum touch targets
 * - Typography: iOS scale (13px caption, 15px body, 17px headline)
 * - Liquid Glass: Translucent modal with backdrop blur
 * - Gestalt Proximity: Related settings grouped together
 */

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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop - iOS style blur */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal - iOS Sheet Style */}
      <div className="relative bg-white dark:bg-[#1C1C1E] rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md max-h-[85vh] overflow-hidden border-t border-white/20 dark:border-white/10 sm:border">
        {/* Drag Handle (mobile) */}
        <div className="sm:hidden flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-[#AEAEB2] dark:bg-[#636366] rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-black/5 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#007AFF]/10 flex items-center justify-center">
              <Settings className="w-5 h-5 text-[#007AFF]" />
            </div>
            <h2 className="text-[20px] font-bold text-[#1D1D1F] dark:text-white">Ayarlar</h2>
          </div>
          {/* Close Button - 44pt touch target */}
          <button
            onClick={onClose}
            className="w-11 h-11 flex items-center justify-center hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] rounded-full transition-colors -mr-2"
          >
            <X className="w-5 h-5 text-[#6E6E73] dark:text-[#8E8E93]" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto max-h-[60vh]">
          {/* Widget Visibility Section */}
          <div className="mb-6">
            <h3 className="text-[13px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider mb-3 ml-1">
              Widget Görünürlüğü
            </h3>
            <div className="bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl overflow-hidden">
              {widgetToggles.map(({ key, label }, index) => (
                <div
                  key={key}
                  className={`flex items-center justify-between px-4 py-3.5 min-h-[52px] ${
                    index !== widgetToggles.length - 1 ? 'border-b border-black/5 dark:border-white/5' : ''
                  }`}
                >
                  <span className="text-[15px] font-medium text-[#1D1D1F] dark:text-white">
                    {label}
                  </span>
                  {/* iOS Toggle Button */}
                  <button
                    onClick={() => toggleWidget(key as keyof DashboardSettings)}
                    className={`w-11 h-11 flex items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${
                      settings[key as keyof DashboardSettings]
                        ? 'bg-[#007AFF] text-white'
                        : 'bg-[#E5E5EA] dark:bg-[#48484A] text-[#8E8E93]'
                    }`}
                  >
                    {settings[key as keyof DashboardSettings] ? (
                      <Eye className="w-5 h-5" />
                    ) : (
                      <EyeOff className="w-5 h-5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Widget Order Section */}
          <div className="mb-6">
            <h3 className="text-[13px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider mb-3 ml-1">
              Widget Sıralaması
            </h3>
            <div className="bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl overflow-hidden">
              {settings.widgetOrder.map((widgetId, index) => (
                <div
                  key={widgetId}
                  className={`flex items-center gap-3 px-4 py-3 min-h-[52px] ${
                    index !== settings.widgetOrder.length - 1 ? 'border-b border-black/5 dark:border-white/5' : ''
                  }`}
                >
                  <GripVertical className="w-4 h-4 text-[#AEAEB2] dark:text-[#636366]" />
                  <span className="flex-1 text-[15px] font-medium text-[#1D1D1F] dark:text-white">
                    {WIDGET_LABELS[widgetId] || widgetId}
                  </span>
                  {/* Reorder Buttons */}
                  <div className="flex gap-1">
                    <button
                      onClick={() => moveWidget(widgetId, 'up')}
                      disabled={index === 0}
                      className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-[#3A3A3C] disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-[#6E6E73] dark:text-[#8E8E93]"
                    >
                      <span className="text-sm font-bold">▲</span>
                    </button>
                    <button
                      onClick={() => moveWidget(widgetId, 'down')}
                      disabled={index === settings.widgetOrder.length - 1}
                      className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-[#3A3A3C] disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-[#6E6E73] dark:text-[#8E8E93]"
                    >
                      <span className="text-sm font-bold">▼</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer - Reset Button */}
        <div className="p-4 border-t border-black/5 dark:border-white/10">
          <button
            onClick={resetToDefault}
            className="w-full flex items-center justify-center gap-2 h-[50px] bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] active:scale-[0.98] text-[#6E6E73] dark:text-[#8E8E93] font-semibold text-[15px] rounded-xl transition-all duration-150"
          >
            <RotateCcw className="w-4 h-4" />
            Varsayılana Sıfırla
          </button>
        </div>
      </div>
    </div>
  );
};
