import {
	DestroyRef,
	ElementRef,
	Injectable,
	InjectionToken,
	Injector,
	NgZone,
	type Provider,
	type Signal,
	computed,
	inject,
} from '@angular/core';
import {
	type BrnHighlightReason,
	type BrnTextDirection,
	BrnTimeExecutor,
	type BrnUnhighlightCause,
	brnMs,
	brnProgram,
	brnPx,
	brnTextDirectionOf,
} from '@spartan-ng/brain/core';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { brnMenuEntries, brnMenuItemHolding, brnMenuVisibleItems } from './brn-menu-dom';
import {
	type BrnMenuRunTarget,
	type BrnMenuTimeCommand,
	brnMenuTimerEnded,
	brnRunMenuCommand,
} from './brn-menu-runner';
import {
	BRN_NO_MENU_LIST,
	type BrnMenuListAnswer,
	type BrnMenuListEvent,
	type BrnMenuListState,
	brnMenuListOf,
	nextBrnMenuListState,
} from './model/brn-menu-list-model';
import {
	BRN_MENU_FREE,
	type BrnMenuCommand,
	type BrnMenuContext,
	type BrnMenuEntry,
	type BrnMenuEvent,
	type BrnMenuResult,
	type BrnMenuState,
	brnInitialMenuState,
	brnMenuDirection,
	brnMenuGraceActive,
	brnMenuHighlightReasonOf,
	brnMenuHighlighted,
	brnMenuIsTyping,
	brnMenuItems,
} from './model/brn-menu-model';
import type { BrnMenuItemFocusability, BrnMenuOrientation } from './model/brn-menu-navigation';
import { nextBrnMenuState } from './model/brn-menu-update';

export const BRN_SAFE_POLYGON_REST_MS = brnMs(100);
export const BRN_SAFE_POLYGON_IDLE_MS = brnMs(150);
export const BRN_SAFE_POLYGON_ROW_REACH = brnPx(8);

export type { BrnMenuItemFocusability };

export interface BrnMenuHighlightDetails {
	/** The item now highlighted, or null when no item is. */
	readonly item: HTMLElement | null;
	readonly reason: BrnHighlightReason;
	/** The DOM event that led to the change, or null when none did. */
	readonly event: Event | null;
	readonly label: string | null;
}

export interface BrnMenuHighlightReporter {
	reportHighlight(details: BrnMenuHighlightDetails): void;
}

/** Provided by the directive that owns a menu's store and reports its highlight changes. */
export const BRN_MENU_HIGHLIGHT_REPORTER = new InjectionToken<BrnMenuHighlightReporter>('BrnMenuHighlightReporter');

export interface BrnMenuItemRef {
	readonly element: HTMLElement;
	focusability(): BrnMenuItemFocusability;
	label(): string | null;
	submenu(): BrnMenuStore | null;
	unhighlighted(cause: BrnUnhighlightCause): void;
	rested(): void;
	abandoned(): void;
}

export interface BrnMenuListRef {
	readonly element: HTMLElement;
	readonly id: Signal<string>;
}

export interface BrnMenuOptions {
	loopFocus(): boolean;
	orientation(): BrnMenuOrientation;
	highlightItemOnHover(): boolean;
	disabled(): boolean;
	skipDisabled(): boolean;
}

export const BRN_MENU_OPTIONS = new InjectionToken<BrnMenuOptions>('BrnMenuOptions');

export const BRN_MENU_PARENT = new InjectionToken<BrnMenuStore | null>('BrnMenuParent');

export type BrnMenuRelayed = 'handled' | 'close' | 'unhandled';

export type BrnMenuKeyRelay = (event: KeyboardEvent) => BrnMenuRelayed;

export const BRN_MENU_KEY_RELAY = new InjectionToken<BrnMenuKeyRelay>('BrnMenuKeyRelay');

type Item = BrnMenuItemRef;

@Injectable()
export class BrnMenuStore {
	public readonly popover = inject(BrnPopover);
	public readonly parent = inject(BRN_MENU_PARENT);
	private readonly _options = inject(BRN_MENU_OPTIONS);
	private readonly _host: Node = inject<ElementRef<Node>>(ElementRef).nativeElement;
	private readonly _highlights = inject(BRN_MENU_HIGHLIGHT_REPORTER, { self: true, optional: true });
	private readonly _target: BrnMenuRunTarget<Item> = {
		injector: inject(Injector),
		destroyRef: inject(DestroyRef),
		time: new BrnTimeExecutor<BrnMenuTimeCommand<Item>>({
			destroyRef: inject(DestroyRef),
			zone: inject(NgZone),
			finished: (ended) => {
				brnMenuTimerEnded(ended, this._target);
			},
		}),
		content: () => this.content(),
		isOpen: () => this.popover.isOpen(),
		entries: () => this.entries(),
		send: (event) => {
			this.send(event);
		},
	};
	private readonly _program = brnProgram<BrnMenuState<Item>, BrnMenuEvent<Item>, BrnMenuCommand<Item>, BrnMenuResult>({
		initial: brnInitialMenuState(),
		update: (state, event) => nextBrnMenuState(state, event, this._context()),
		run: (command) => {
			brnRunMenuCommand(command, this._target);
		},
	});

	private readonly _listProgram = brnProgram<
		BrnMenuListState<BrnMenuListRef>,
		BrnMenuListEvent<BrnMenuListRef>,
		never,
		BrnMenuListAnswer
	>({
		initial: BRN_NO_MENU_LIST,
		update: nextBrnMenuListState,
		run: () => undefined,
	});

	public readonly list = computed(() => brnMenuListOf(this._listProgram.state()));
	/** The element with the menu role: the list, or the popup without one. */
	public readonly controlledId = computed(() => this.list()?.id() ?? this.popover.contentId());
	public readonly highlighted = computed(() => brnMenuHighlighted(this._program.state()));
	public readonly direction = computed<BrnTextDirection>(() => brnMenuDirection(this._program.state()));
	public readonly graceActive = computed(() => brnMenuGraceActive(this._program.state()));

	constructor() {
		this.popover.behavior.use({
			announces: () => true,
			ignoresAdded: () => true,
			announced: (announcement) => {
				if (announcement.type === 'announce-closed') this.send({ type: 'closed' });
			},
		});
		this._target.destroyRef.onDestroy(() => {
			this.send({ type: 'destroyed' });
		});
	}

	public send(event: BrnMenuEvent<BrnMenuItemRef>, cause: Event | null = null): BrnMenuResult {
		const before = brnMenuHighlighted(this._program.state());
		const outcome = this._program.send(event);
		if (outcome.kind !== 'stepped') return BRN_MENU_FREE;
		const after = brnMenuHighlighted(this._program.state());
		if (after !== before) {
			this._highlights?.reportHighlight({
				item: after?.element ?? null,
				reason: brnMenuHighlightReasonOf(this._program.state()),
				event: cause,
				label: after?.label() ?? null,
			});
		}
		return outcome.result;
	}

	public listRendered(list: BrnMenuListRef): BrnMenuListAnswer {
		const outcome = this._listProgram.send({ type: 'list-rendered', list });
		return outcome.kind === 'stepped' ? outcome.result : 'accepted';
	}

	public listRemoved(list: BrnMenuListRef): void {
		this._listProgram.send({ type: 'list-removed', list });
	}

	public orientation(): BrnMenuOrientation {
		return this._options.orientation();
	}

	public disabled(): boolean {
		return this._options.disabled();
	}

	public skipsDisabled(): boolean {
		return this._options.skipDisabled();
	}

	public highlightItemOnHover(): boolean {
		return this._options.highlightItemOnHover();
	}

	public content(): HTMLElement | null {
		return this.popover.parts.content();
	}

	public items(): BrnMenuItemRef[] {
		return brnMenuVisibleItems(brnMenuItems(this._program.state()));
	}

	public entries(): BrnMenuEntry<BrnMenuItemRef>[] {
		return brnMenuEntries(brnMenuItems(this._program.state()));
	}

	public itemAt(node: EventTarget | null): BrnMenuItemRef | null {
		return brnMenuItemHolding(brnMenuItems(this._program.state()), node);
	}

	public itemOpening(submenu: BrnMenuStore): BrnMenuItemRef | null {
		return brnMenuItems(this._program.state()).find((item) => item.submenu() === submenu) ?? null;
	}

	public isTyping(at: number): boolean {
		return brnMenuIsTyping(this._program.state(), at);
	}

	public mountedDirection(): BrnTextDirection | null {
		const host = this._host instanceof Element ? this._host : this._host.parentElement;
		const anchor = this.popover.parts.anchor();
		const area = anchor instanceof Element ? anchor : (anchor?.contextElement ?? null);
		const source = this.popover.parts.triggerElement(null) ?? area ?? this.parent?.content() ?? host;
		return source === null ? null : brnTextDirectionOf(source);
	}

	private _context(): BrnMenuContext {
		return {
			loopFocus: this._options.loopFocus(),
			skipDisabled: this._options.skipDisabled(),
			disabled: this._options.disabled(),
			graceRestMs: BRN_SAFE_POLYGON_REST_MS,
			graceIdleMs: BRN_SAFE_POLYGON_IDLE_MS,
			graceRowReach: BRN_SAFE_POLYGON_ROW_REACH,
		};
	}
}

export function provideBrnMenuStore(options: () => BrnMenuOptions): Provider[] {
	return [
		{ provide: BRN_MENU_OPTIONS, useFactory: options },
		{ provide: BRN_MENU_PARENT, useValue: null },
		BrnMenuStore,
	];
}

export function provideBrnSubmenuStore(options: () => BrnMenuOptions): Provider[] {
	return [
		{ provide: BRN_MENU_OPTIONS, useFactory: options },
		{ provide: BRN_MENU_PARENT, useFactory: () => inject(BrnMenuStore, { skipSelf: true, optional: true }) },
		BrnMenuStore,
	];
}
