import { ElementRef, Injector, inject, runInInjectionContext } from '@angular/core';
import type { BrnPopoverApi } from './brn-popover-api';
import { injectBrnPopoverParent } from './brn-popover-parent';
import {
	type BrnPopoverConfig,
	type BrnPopoverOptions,
	type BrnPopoverSetting,
	injectBrnPopoverOwnConfig,
} from './settings/brn-popover-settings';

export interface InjectBrnPopoverConfig {
	readonly overridable?: readonly BrnPopoverSetting[];
	readonly name?: string;
	readonly injector?: Injector;
}

function currentInjector(): Injector {
	try {
		return inject(Injector);
	} catch {
		throw new Error(
			'injectBrnPopover() must be called in a field or constructor, or given { injector }. ' +
				'It needs an injection context to find the popover. ' +
				'Fix: call it in a field initializer or the constructor, or pass `{ injector }`.',
		);
	}
}

export function injectBrnPopover(options?: BrnPopoverOptions, config: InjectBrnPopoverConfig = {}): BrnPopoverApi {
	return injectOverridden(options, config);
}

function injectOverridden(options: BrnPopoverOptions | undefined, config: InjectBrnPopoverConfig): BrnPopoverApi {
	const injector = config.injector ?? currentInjector();
	return runInInjectionContext(injector, () => {
		const popover = injectBrnPopoverParent('injectBrnPopover()');
		if (options === undefined && config.overridable === undefined) return popover.api;
		const element = inject<ElementRef<HTMLElement | Comment>>(ElementRef).nativeElement;
		popover.addOverride(
			{
				options: options ?? {},
				overridable: config.overridable === undefined ? 'all' : new Set(config.overridable),
				name:
					config.name ??
					(element instanceof Element ? `a directive on <${element.localName}>` : 'a directive on <ng-container>'),
			},
			element,
		);
		return popover.api;
	});
}

export type BrnPopoverPositionKey = 'side' | 'align' | 'sideOffset' | 'alignOffset' | 'fallbackAxisSide';

export type BrnPopoverPosition<Key extends BrnPopoverPositionKey> = {
	readonly [Name in Key]: () => BrnPopoverConfig[Name];
};

export function injectBrnPopoverWithPosition<Key extends BrnPopoverPositionKey>(
	position: BrnPopoverPosition<Key>,
	name: string,
): BrnPopoverApi {
	const { side, align, sideOffset, alignOffset, fallbackAxisSide }: Partial<BrnPopoverPosition<BrnPopoverPositionKey>> =
		position;
	const own = injectBrnPopoverOwnConfig();
	return injectOverridden(
		{
			...(side && { side: () => own.side ?? side() }),
			...(align && { align: () => own.align ?? align() }),
			...(sideOffset && { sideOffset: () => own.sideOffset ?? sideOffset() }),
			...(alignOffset && { alignOffset: () => own.alignOffset ?? alignOffset() }),
			...(fallbackAxisSide && { fallbackAxisSide: () => own.fallbackAxisSide ?? fallbackAxisSide() }),
		},
		{ name },
	);
}
