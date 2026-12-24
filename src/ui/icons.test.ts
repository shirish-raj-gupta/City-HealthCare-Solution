import { expect, it } from 'vitest';
import { AUTOS } from '../data/seed';
import { ICONS, isIcon } from './icons';

// Lucide renames icons between versions and leaves a file behind without the drawing.
it('every icon has a drawing', () => {
  const empty = Object.entries(ICONS).filter(([, [mod]]) => !(mod as { __iconData?: { node?: unknown[] } }).__iconData?.node?.length);
  expect(empty.map(([name]) => name)).toEqual([]);
  expect(AUTOS.filter((a) => !isIcon(a.icon))).toEqual([]);
});
