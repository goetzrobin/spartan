import { BrnTextarea } from './lib/brn-textarea';

export * from './lib/brn-textarea';

export const BrnTextareaImports = [BrnTextarea] as const;

export type { BrnFieldControlChangeDetails as BrnTextareaChangeDetails } from '@spartan-ng/brain/field-next';
