import { BlocksAvatar } from '@winkfold/avatars/blocks';

interface SelectionAvatarProps {
  kind: 'profile' | 'budget';
  selectionId: string;
  size?: number;
}

/** Decorative avatar computed locally from an app key, never from contact details. */
export function SelectionAvatar({ kind, selectionId, size = 32 }: SelectionAvatarProps) {
  return (
    <BlocksAvatar
      name={`harcamatakip:${kind}:${selectionId}`}
      shape="squircle"
      colors="editorial"
      size={size}
      motion="off"
      interactive={false}
      embedStyles={false}
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    />
  );
}
