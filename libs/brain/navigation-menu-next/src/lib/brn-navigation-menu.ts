import { Directive, type TemplateRef, computed, inject, input, output, signal } from '@angular/core';
import {
	BRN_POPOVER_MODAL,
	BrnPopover,
	type BrnTriggerId,
	brnMilliseconds,
	injectBrnPopover,
} from '@spartan-ng/brain/popover-next';

export type BrnNavigationMenuOrientation = 'horizontal' | 'vertical';

export type BrnNavigationMenuDirection = 'left' | 'right' | 'up' | 'down';

export interface BrnNavigationMenuItemRef {
	readonly element: HTMLElement;
	value(): unknown;
	trigger(): BrnTriggerId | null;
	template(): TemplateRef<unknown> | null;
}

function orientationInput(value: unknown): BrnNavigationMenuOrientation {
	if (value === 'vertical' || value === 'horizontal') return value;
	throw new Error(`BrnNavigationMenu: orientation must be one of vertical, horizontal, got "${String(value)}".`);
}

function follows(a: Element, b: Element): boolean {
	return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

export function brnNavigationMenuParent<T>(parent: T | null, part: string, needs: string): T {
	if (parent !== null) return parent;
	throw new Error(`BrnNavigationMenu: ${part} must be placed inside an element with ${needs}.`);
}

@Directive({
	selector: '[brnNavigationMenu],brn-navigation-menu',
	exportAs: 'brnNavigationMenu',
	providers: [{ provide: BRN_POPOVER_MODAL, useValue: false }],
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: ['side', 'align', 'sideOffset', 'alignOffset', 'collisionPadding', 'keepMounted'],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
	host: { '[attr.data-orientation]': 'orientation()' },
})
export class BrnNavigationMenu {
	public readonly orientation = input<BrnNavigationMenuOrientation, unknown>('horizontal', {
		transform: orientationInput,
	});
	public readonly delay = input<number, unknown>(50, { transform: brnMilliseconds('delay', 50) });
	public readonly closeDelay = input<number, unknown>(50, { transform: brnMilliseconds('closeDelay', 50) });
	public readonly valueChange = output<unknown>();

	public readonly popover = inject(BrnPopover);
	public readonly api = this.popover.api;
	public readonly isOpen = this.popover.isOpen;
	private readonly _items = signal<readonly BrnNavigationMenuItemRef[]>([]);
	private readonly _direction = signal<BrnNavigationMenuDirection | null>(null);
	private _last: BrnNavigationMenuItemRef | null = null;

	public readonly activationDirection = this._direction.asReadonly();
	public readonly active = computed(() => {
		const state = this.popover.api.state();
		if (state.kind !== 'open') return null;
		const trigger = state.owner.trigger;
		return this._items().find((item) => item.trigger() === trigger) ?? null;
	});
	public readonly shown = computed(() => {
		const state = this.popover.api.state();
		if (state.kind !== 'open' && state.kind !== 'closing') return null;
		const trigger = state.owner.trigger;
		return this._items().find((item) => item.trigger() === trigger) ?? null;
	});
	public readonly value = computed(() => this.active()?.value() ?? null);

	constructor() {
		injectBrnPopover(
			{ side: () => (this.orientation() === 'vertical' ? 'right' : 'bottom'), align: () => 'center' },
			{ name: 'brnNavigationMenu' },
		);
		this.popover.openChange.subscribe(() => {
			this._activate(this.active());
		});
	}

	public register(item: BrnNavigationMenuItemRef): () => void {
		this._items.update((items) => [...items, item]);
		return () => {
			this._items.update((items) => items.filter((other) => other !== item));
		};
	}

	private _activate(item: BrnNavigationMenuItemRef | null): void {
		const last = this._last;
		if (item === last) return;
		this._last = item;
		if (item === null || last === null) this._direction.set(null);
		else this._direction.set(this._towards(follows(last.element, item.element)));
		this.valueChange.emit(item?.value() ?? null);
	}

	private _towards(forward: boolean): BrnNavigationMenuDirection {
		if (this.orientation() === 'vertical') return forward ? 'down' : 'up';
		const rtl = getComputedStyle(this.popover.element).direction === 'rtl';
		return forward === rtl ? 'left' : 'right';
	}
}
