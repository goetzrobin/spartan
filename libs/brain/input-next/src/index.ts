import { BrnInput } from './lib/brn-input';

export * from './lib/brn-input';

export const BrnInputImports = [BrnInput] as const;

export type { BrnFieldControlChangeDetails as BrnInputChangeDetails } from '@spartan-ng/brain/field-next';
