import {
	type AfterContentInit,
	Directive,
	ElementRef,
	Injector,
	type OnChanges,
	type SimpleChanges,
	type TemplateRef,
	computed,
	inject,
	input,
	output,
	signal,
} from '@angular/core';
import {
	BRN_POPOVER_MODAL,
	BrnPopover,
	type BrnTriggerId,
	brnMilliseconds,
	injectBrnPopover,
} from '@spartan-ng/brain/popover-next';
import { type BrnNavigationMenuOrientation, injectBrnNavigationMenuConfig } from './brn-navigation-menu-config';
import { BrnNavigationMenuMotion } from './brn-navigation-menu-motion';
import { brnNavigationMenuMeasured, brnNavigationMenuNoParts } from './brn-navigation-menu-parts';
import { brnNavigationMenuTabTarget } from './model/brn-navigation-menu-keys';
import type { BrnNavigationMenuSizeEvent } from './model/brn-navigation-menu-size';
import {
	type BrnNavigationMenuValueCommand,
	type BrnNavigationMenuValueEvent,
	initialBrnNavigationMenuValue,
	nextBrnNavigationMenuValue,
} from './model/brn-navigation-menu-value';

export type { BrnNavigationMenuOrientation } from './brn-navigation-menu-config';

export type BrnNavigationMenuDirection = 'left' | 'right' | 'up' | 'down';

export interface BrnNavigationMenuStop {
	readonly element: HTMLElement;
	readonly menu: BrnNavigationMenu;
	readonly item: BrnNavigationMenuItemRef | null;
	readonly place: BrnNavigationMenuStopPlace;
	readonly panel: BrnNavigationMenuItemRef | null;
	disabled(): boolean;
}

export type BrnNavigationMenuStopPlace = 'list' | 'panel';

export type BrnNavigationMenuLevel = 'root' | 'nested';

export type BrnNavigationMenuLandmark = 'own' | 'host-nav' | 'none';

export interface BrnNavigationMenuItemRef {
	readonly element: HTMLElement;
	value(): unknown;
	trigger(): BrnTriggerId | null;
	template(): TemplateRef<unknown> | null;
	keepMounted(): boolean;
}

export type BrnNavigationMenuViewportRef = object;

function orientationInput(value: unknown): BrnNavigationMenuOrientation {
	if (value === 'vertical' || value === 'horizontal') return value;
	throw new Error(`BrnNavigationMenu: orientation must be one of vertical, horizontal, got "${String(value)}".`);
}

function follows(a: Element, b: Element): boolean {
	return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

function brnNavigationMenuLandmark(level: BrnNavigationMenuLevel, element: HTMLElement): BrnNavigationMenuLandmark {
	if (level === 'nested') return 'none';
	return element.localName === 'nav' ? 'host-nav' : 'own';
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
	host: {
		'[attr.role]': 'landmark === "own" ? "navigation" : null',
		'[attr.data-orientation]': 'orientation()',
	},
})
export class BrnNavigationMenu implements OnChanges, AfterContentInit {
	private readonly _config = injectBrnNavigationMenuConfig();
	public readonly orientation = input<BrnNavigationMenuOrientation, unknown>(this._config.orientation, {
		transform: orientationInput,
	});
	public readonly delay = input<number, unknown>(this._config.delay, {
		transform: brnMilliseconds('delay', this._config.delay),
	});
	public readonly closeDelay = input<number, unknown>(this._config.closeDelay, {
		transform: brnMilliseconds('closeDelay', this._config.closeDelay),
	});
	public readonly value = input<unknown>(undefined);
	public readonly defaultValue = input<unknown>(null);
	public readonly valueChange = output<unknown>();

	public readonly parent = inject(BrnNavigationMenu, { skipSelf: true, optional: true });
	public readonly level: BrnNavigationMenuLevel = this.parent === null ? 'root' : 'nested';
	public readonly popover = inject(BrnPopover);
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly api = this.popover.api;
	public readonly isOpen = this.popover.isOpen;
	public readonly landmark: BrnNavigationMenuLandmark = brnNavigationMenuLandmark(this.level, this.element);
	private readonly _parts = signal(brnNavigationMenuNoParts());
	public readonly items = computed(() => this._parts().items);
	public readonly keptHost = computed(() => this._parts().viewports[0] ?? null);
	private readonly _value = signal(initialBrnNavigationMenuValue());
	public readonly stops = computed(() => this._parts().stops);
	public readonly size = computed(() => this._parts().size);
	public readonly motion = new BrnNavigationMenuMotion(inject(Injector), this._parts);

	public readonly active = computed(() => {
		const state = this.popover.api.state();
		return state.kind === 'open' ? this._itemOf(state.owner.trigger) : null;
	});
	public readonly shown = computed(() => {
		const state = this.popover.api.state();
		return state.kind === 'open' || state.kind === 'closing' ? this._itemOf(state.owner.trigger) : null;
	});
	public readonly activationDirection = computed(() => {
		const state = this.popover.api.state();
		if (state.kind !== 'open' || state.switchedFrom === null) return null;
		const from = this._itemOf(state.switchedFrom);
		const to = this.active();
		return from === null || to === null ? null : this._towards(follows(from.element, to.element));
	});

	constructor() {
		injectBrnPopover(
			{ side: () => (this.orientation() === 'vertical' ? 'right' : 'bottom'), align: () => 'center' },
			{ name: 'brnNavigationMenu' },
		);
		this.popover.behavior.use({
			initialFocus: () => (input) => input !== null,
			ownerChanged: (change) => {
				this.motion.ownerChanged(this._itemOf(change.from), this._itemOf(change.to));
			},
		});
		this.popover.openChange.subscribe(() => {
			this._dispatch({ type: 'shown', value: this._activeValue() });
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnNavigationMenu>): void {
		if (changes.value !== undefined && !changes.value.firstChange && this.value() !== undefined) {
			this._dispatch({ type: 'value-input', value: this.value() });
		}
	}

	ngAfterContentInit(): void {
		this._dispatch({ type: 'items-ready', value: this.value() ?? null, defaultValue: this.defaultValue() });
	}

	public register(item: BrnNavigationMenuItemRef): () => void {
		this._parts.update((parts) => ({ ...parts, items: [...parts.items, item] }));
		return () => {
			this._parts.update((parts) => ({ ...parts, items: parts.items.filter((other) => other !== item) }));
		};
	}

	public registerViewport(viewport: BrnNavigationMenuViewportRef): () => void {
		this._parts.update((parts) => ({ ...parts, viewports: [...parts.viewports, viewport] }));
		return () => {
			this._parts.update((parts) => ({ ...parts, viewports: parts.viewports.filter((other) => other !== viewport) }));
		};
	}

	public registerStop(stop: BrnNavigationMenuStop): () => void {
		this._parts.update((parts) => ({ ...parts, stops: [...parts.stops, stop] }));
		return () => {
			this._parts.update((parts) => ({ ...parts, stops: parts.stops.filter((other) => other !== stop) }));
		};
	}

	public viewportMeasured(width: number, height: number): void {
		this._measure({ type: 'viewport-measured', width, height });
	}

	public viewportDetached(): void {
		this._measure({ type: 'viewport-detached' });
		this.motion.viewportDetached();
	}

	public listStops(): BrnNavigationMenuStop[] {
		return this._ordered((stop) => stop.menu === this && stop.place === 'list');
	}

	public panelStops(panel: BrnNavigationMenuItemRef | null): BrnNavigationMenuStop[] {
		return panel === null ? [] : this._ordered((stop) => stop.panel === panel);
	}

	public tabTarget(from: EventTarget | null, shift: boolean): HTMLElement | null {
		const owner = this.active();
		const list = this.listStops();
		const panel = this.panelStops(owner);
		const stops = [...list, ...panel];
		const ownerIndex = stops.findIndex((stop) => owner !== null && stop.item === owner);
		const index = brnNavigationMenuTabTarget({
			entries: [
				...list.map((stop) => ({ place: 'list' as const, disabled: stop.disabled() })),
				...panel.map((stop) => ({ place: 'panel' as const, disabled: stop.disabled() })),
			],
			current: stops.findIndex((stop) => stop.element === from),
			owner: ownerIndex === -1 ? null : ownerIndex,
			shift,
		});
		return index === null ? null : (stops[index]?.element ?? null);
	}

	public linkPressed(): void {
		this.popover.send({ type: 'close-press' });
		this.parent?.linkPressed();
	}

	public root(): BrnNavigationMenu {
		return this.parent?.root() ?? this;
	}

	public close(): void {
		this.api.close();
	}

	private _measure(event: BrnNavigationMenuSizeEvent): void {
		this._parts.update((parts) => brnNavigationMenuMeasured(parts, event));
	}

	private _dispatch(event: BrnNavigationMenuValueEvent): void {
		const step = nextBrnNavigationMenuValue(this._value(), event, { controlled: this.value() !== undefined });
		this._value.set(step.state);
		for (const command of step.commands) this._run(command);
	}

	private _run(command: BrnNavigationMenuValueCommand): void {
		switch (command.type) {
			case 'show': {
				this._show(command.value);
				return;
			}
			case 'emit-value': {
				this.valueChange.emit(command.value);
				return;
			}
		}
	}

	private _show(value: unknown): void {
		const owner = this.popover.owner();
		const trigger =
			this._parts()
				.items.find((item) => Object.is(item.value(), value))
				?.trigger() ?? null;
		if (value !== null && trigger === null) {
			this._dispatch({ type: 'show-unmatched', value, shown: this._activeValue() });
			return;
		}
		if (trigger === null) owner.close();
		else owner.open(trigger);
		this._dispatch({ type: 'show-settled', value, shown: this._activeValue() });
	}

	private _activeValue(): unknown {
		return this.active()?.value() ?? null;
	}

	private _ordered(keep: (stop: BrnNavigationMenuStop) => boolean): BrnNavigationMenuStop[] {
		return this.root()
			.stops()
			.filter(keep)
			.sort((a, b) => (follows(a.element, b.element) ? -1 : 1));
	}

	private _itemOf(trigger: BrnTriggerId | null): BrnNavigationMenuItemRef | null {
		if (trigger === null) return null;
		return this._parts().items.find((item) => item.trigger() === trigger) ?? null;
	}

	private _towards(forward: boolean): BrnNavigationMenuDirection {
		if (this.orientation() === 'vertical') return forward ? 'down' : 'up';
		const rtl = getComputedStyle(this.element).direction === 'rtl';
		return forward === rtl ? 'left' : 'right';
	}
}
