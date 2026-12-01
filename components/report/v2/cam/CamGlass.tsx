/**
 * Glisse (Liquid Glass) controls used by the "Cam" style. This module is only
 * ever reached through React.lazy (see ./lazy.ts), so the glisse library and
 * its injected stylesheet stay out of the bundle for every other style.
 */
import React from 'react';
import { SegmentedControl, Sheet, Switch, TabBar } from 'glisse';

export interface CamTabItem {
  value: string;
  label: string;
  icon: React.ReactNode;
}

export const CamTabBar: React.FC<{
  items: CamTabItem[];
  value: string;
  onValueChange: (value: string) => void;
}> = ({ items, value, onValueChange }) => (
  <nav className='ht3-cam-tabbar' aria-label='Ana navigasyon'>
    <TabBar items={items} value={value} onValueChange={onValueChange} />
  </nav>
);

export const CamSegmented: React.FC<{
  items: { value: string; label: string }[];
  value: string | null;
  onValueChange: (value: string) => void;
  ariaLabel: string;
}> = ({ items, value, onValueChange, ariaLabel }) => (
  <div className='ht3-cam-segmented'>
    <SegmentedControl
      aria-label={ariaLabel}
      size='md'
      items={items}
      value={value}
      onValueChange={onValueChange}
    />
  </div>
);

export const CamSwitch: React.FC<{
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  'aria-label': string;
}> = (props) => <Switch {...props} />;

export const CamSheet: React.FC<{
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ isOpen, title, onClose, children }) => (
  <Sheet
    className='ht3-cam-sheet'
    open={isOpen}
    onOpenChange={(open) => {
      if (!open) onClose();
    }}
    title={title}
    handle
    closeButton
    fadeFromIndex={0}
  >
    <div className='ht3-cam-sheet-body'>{children}</div>
  </Sheet>
);
