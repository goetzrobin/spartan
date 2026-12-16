import { Directive, input, signal } from '@angular/core';
import { BrnButton } from '@spartan-ng/brain/button-next';
import { classes } from '@spartan-ng/helm/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'cn';
import { injectHlmButtonSettings } from './hlm-button.token';

export const buttonVariants = cva(
	'spartan-button group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-all outline-none select-none disabled:pointer-events-none disabled:opacity-50 data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
	{
		variants: {
			variant: {
				default: 'spartan-button-variant-default',
				outline: 'spartan-button-variant-outline',
				secondary: 'spartan-button-variant-secondary',
				ghost: 'spartan-button-variant-ghost',
				destructive: 'spartan-button-variant-destructive',
				link: 'spartan-button-variant-link',
			},
			size: {
				default: 'spartan-button-size-default',
				xs: 'spartan-button-size-xs',
				sm: 'spartan-button-size-sm',
				lg: 'spartan-button-size-lg',
				icon: 'spartan-button-size-icon',
				'icon-xs': 'spartan-button-size-icon-xs',
				'icon-sm': 'spartan-button-size-icon-sm',
				'icon-lg': 'spartan-button-size-icon-lg',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;

@Directive({
	selector: '[hlmBtn],[hlmButton]',
	exportAs: 'hlmButton,hlmBtn',
	hostDirectives: [
		{
			directive: BrnButton,
			inputs: ['disabled', 'focusableWhenDisabled', 'nativeButton', 'pending', 'type', 'tabindex', 'id'],
		},
	],
	host: { 'data-slot': 'button' },
})
export class HlmButton {
	private readonly _additionalClasses = signal<ClassValue>('');

	public readonly variant = input<ButtonVariants['variant']>(undefined);

	public readonly size = input<ButtonVariants['size']>(undefined);

	public readonly settings = injectHlmButtonSettings(this);

	constructor() {
		classes(() => [
			buttonVariants({ variant: this.settings.variant(), size: this.settings.size() }),
			this._additionalClasses(),
		]);
	}

	public setClass(classes: string): void {
		this._additionalClasses.set(classes);
	}
}
