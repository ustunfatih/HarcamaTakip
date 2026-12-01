/**
 * Glisse (Liquid Glass) controls for the app's control and navigation layer,
 * used by every style. Following Apple's HIG, glass is kept to the functional
 * layer that floats over content (tab bar, toolbar buttons, sheets, segmented
 * controls, toggles); cards in the content layer keep each style's own look.
 *
 * Only ever reached through React.lazy (see ./lazy.ts), so the glisse library
 * and its injected stylesheet stay out of the startup bundle.
 */
import React from 'react';
import { Button, SegmentedControl, Sheet, Switch, TabBar } from 'glisse';

export interface GlassTabItem {
  value: string;
  label: string;
  icon: React.ReactNode;
}

export const GlassTabBar: React.FC<{
  items: GlassTabItem[];
  value: string;
  onValueChange: (value: string) => void;
}> = ({ items, value, onValueChange }) => (
  <nav className='ht3-glass-tabbar' aria-label='Ana navigasyon'>
    <TabBar items={items} value={value} onValueChange={onValueChange} />
  </nav>
);

export const GlassSegmented: React.FC<{
  items: { value: string; label: string }[];
  value: string | null;
  onValueChange: (value: string) => void;
  ariaLabel: string;
}> = ({ items, value, onValueChange, ariaLabel }) => (
  <div className='ht3-glass-segmented'>
    <SegmentedControl
      aria-label={ariaLabel}
      size='md'
      items={items}
      value={value}
      onValueChange={onValueChange}
    />
  </div>
);

export const GlassSwitch: React.FC<{
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  'aria-label': string;
}> = (props) => <Switch {...props} />;

export type GlassButtonProps = React.ComponentProps<typeof Button>;

export const GlassButton: React.FC<GlassButtonProps> = (props) => <Button size='lg' {...props} />;

export const GlassSheet: React.FC<{
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ isOpen, title, onClose, children }) => (
  <Sheet
    className='ht3-glass-sheet'
    open={isOpen}
    onOpenChange={(open) => {
      if (!open) onClose();
    }}
    title={title}
    handle
    closeButton
    fadeFromIndex={0}
  >
    <div className='ht3-glass-sheet-body'>{children}</div>
  </Sheet>
);
