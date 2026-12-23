// Class strings as the CLI writes them into a user's files (style nova), plus consumer classes that conflict.
export const CARD =
	'ring-foreground/10 bg-card text-card-foreground gap-4 overflow-hidden rounded-xl py-4 text-sm ring-1 group/card flex flex-col';
export const TITLE = 'text-base leading-snug font-medium';
export const CONTENT = 'px-4';
export const BASE =
	'group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-all outline-none select-none rounded-lg border border-transparent text-sm font-medium focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-50';
export const VARIANT = {
	default: 'bg-primary text-primary-foreground hover:bg-primary/80',
	outline: 'border-border bg-background hover:bg-muted hover:text-foreground',
};
export const SIZE = { default: 'h-8 gap-1.5 px-2.5', sm: 'h-7 gap-1 px-2 text-xs' };
export type Variant = keyof typeof VARIANT;
export type Size = keyof typeof SIZE;
export const button = (variant: Variant, size: Size) => `${BASE} ${VARIANT[variant]} ${SIZE[size]}`;
