import {
	type AfterContentInit,
	Directive,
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
	disabled(): boolean;
}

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
	host: {
		'[attr.role]': '_landmark || parent !== null ? null : "navigation"',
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
	public readonly value = input<unknown>(null);
	public readonly defaultValue = input<unknown>(null);
	public readonly valueChange = output<unknown>();

	public readonly parent = inject(BrnNavigationMenu, { skipSelf: true, optional: true });
	public readonly popover = inject(BrnPopover);
	public readonly api = this.popover.api;
	public readonly isOpen = this.popover.isOpen;
	protected readonly _landmark = this.popover.element.localName === 'nav';
	private readonly _items = signal<readonly BrnNavigationMenuItemRef[]>([]);
	private readonly _reported = signal(initialBrnNavigationMenuValue());
	private readonly _stops = signal<readonly BrnNavigationMenuStop[]>([]);
	public readonly stops = this._stops.asReadonly();
	private readonly _inlineViewport = signal<HTMLElement | null>(null);
	public readonly inlineViewport = this._inlineViewport.asReadonly();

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
		this.popover.behavior.use({ initialFocus: () => (input) => input !== null });
		this.popover.openChange.subscribe(() => {
			this._dispatch({ type: 'shown', value: this.active()?.value() ?? null });
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnNavigationMenu>): void {
		if (changes.value !== undefined && !changes.value.firstChange) {
			this._dispatch({ type: 'value-input', value: this.value() });
		}
	}

	ngAfterContentInit(): void {
		this._dispatch({ type: 'items-ready', value: this.value() ?? this.defaultValue() });
	}

	public register(item: BrnNavigationMenuItemRef): () => void {
		this._items.update((items) => [...items, item]);
		return () => {
			this._items.update((items) => items.filter((other) => other !== item));
		};
	}

	public registerStop(stop: BrnNavigationMenuStop): () => void {
		this._stops.update((stops) => [...stops, stop]);
		return () => {
			this._stops.update((stops) => stops.filter((other) => other !== stop));
		};
	}

	public attachInlineViewport(element: HTMLElement): () => void {
		this._inlineViewport.set(element);
		return () => {
			this._inlineViewport.update((current) => (current === element ? null : current));
		};
	}

	public tabStopsWithin(element: HTMLElement): BrnNavigationMenuStop[] {
		return this.root()
			.stops()
			.filter((stop) => !stop.disabled() && element.contains(stop.element))
			.sort((a, b) => (follows(a.element, b.element) ? -1 : 1));
	}

	public root(): BrnNavigationMenu {
		return this.parent?.root() ?? this;
	}

	public close(): void {
		this.api.close();
	}

	private _dispatch(event: BrnNavigationMenuValueEvent): void {
		const step = nextBrnNavigationMenuValue(this._reported(), event);
		this._reported.set(step.state);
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
		if (value === null) {
			owner.close();
			return;
		}
		const trigger =
			this._items()
				.find((item) => Object.is(item.value(), value))
				?.trigger() ?? null;
		if (trigger !== null) owner.open(trigger);
	}

	private _itemOf(trigger: BrnTriggerId | null): BrnNavigationMenuItemRef | null {
		if (trigger === null) return null;
		return this._items().find((item) => item.trigger() === trigger) ?? null;
	}

	private _towards(forward: boolean): BrnNavigationMenuDirection {
		if (this.orientation() === 'vertical') return forward ? 'down' : 'up';
		const rtl = getComputedStyle(this.popover.element).direction === 'rtl';
		return forward === rtl ? 'left' : 'right';
	}
}
