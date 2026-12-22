import {
	DestroyRef,
	ElementRef,
	Injectable,
	Injector,
	NgZone,
	type Provider,
	computed,
	inject,
	untracked,
} from '@angular/core';
import {
	type BrnPressInput,
	type BrnTextDirection,
	BrnTimeExecutor,
	brnMs,
	brnProgram,
	brnPx,
	brnTextDirectionOf,
} from '@spartan-ng/brain/core';
import { BrnPopover, type BrnPopoverAnnouncement } from '@spartan-ng/brain/popover-next';
import { brnMenuEntries, brnMenuItemHolding, brnMenuVisibleItems } from './brn-menu-dom';
import { BRN_MENU_FILTER } from './brn-menu-filter-token';
import type { BrnMenuInputRef } from './brn-menu-filter-types';
import { brnMenuListProgram } from './brn-menu-list-program';
import {
	type BrnMenuRunTarget,
	type BrnMenuTimeCommand,
	brnMenuTimerEnded,
	brnRunMenuCommand,
} from './brn-menu-runner';
import {
	BRN_MENU_HIGHLIGHT_REPORTER,
	BRN_MENU_OPTIONS,
	BRN_MENU_PARENT,
	type BrnMenuItemRef,
	type BrnMenuListRef,
	type BrnMenuOptions,
} from './brn-menu-store-types';
import {
	brnMenuFilterStateOf,
	brnMenuHiddenItems,
	brnMenuInputOf,
	brnMenuInputValue,
	brnMenuReportedReason,
} from './model/brn-menu-derived';
import { type BrnMenuFocusModel, brnMenuRovingFocus, brnMenuVirtualFocus } from './model/brn-menu-focus-state';
import { brnMenuListOf } from './model/brn-menu-list-model';
import {
	BRN_MENU_FREE,
	type BrnMenuCommand,
	type BrnMenuContext,
	type BrnMenuEntry,
	type BrnMenuEvent,
	type BrnMenuOpenedBy,
	type BrnMenuResult,
	type BrnMenuState,
	brnInitialMenuState,
	brnMenuDirection,
	brnMenuGraceActive,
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

export {
	BRN_MENU_HIGHLIGHT_REPORTER,
	BRN_MENU_KEY_RELAY,
	BRN_MENU_OPTIONS,
	BRN_MENU_PARENT,
	type BrnMenuHighlightDetails,
	type BrnMenuHighlightReporter,
	type BrnMenuItemRef,
	type BrnMenuKeyRelay,
	type BrnMenuListRef,
	type BrnMenuOptions,
	type BrnMenuRelayed,
} from './brn-menu-store-types';

type Item = BrnMenuItemRef;
type State = BrnMenuState<Item, BrnMenuInputRef>;
type MenuEvent = BrnMenuEvent<Item, BrnMenuInputRef>;

function brnMenuOpenedBy(input: BrnPressInput | null): BrnMenuOpenedBy {
	if (input === null) return 'program';
	return input === 'keyboard' ? 'keyboard' : 'pointer';
}

@Injectable()
export class BrnMenuStore {
	public readonly popover = inject(BrnPopover);
	public readonly parent = inject(BRN_MENU_PARENT);
	public readonly filter = inject(BRN_MENU_FILTER, { self: true, optional: true });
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
		filtered: (command) => {
			this.filter?.run(command);
		},
		focusInput: () => {
			untracked(this.input)?.focus();
		},
		writeInput: () => {
			untracked(this.input)?.write(untracked(this.inputValue));
		},
		readItems: () => {
			this.filter?.readItems();
		},
		send: (event) => {
			this.send(event);
		},
	};
	private readonly _program = brnProgram<State, MenuEvent, BrnMenuCommand<Item>, BrnMenuResult>({
		initial: brnInitialMenuState(
			this.filter === null ? brnMenuRovingFocus() : brnMenuVirtualFocus(untracked(this.filter.matching)),
		),
		update: (state, event) => nextBrnMenuState(state, event, this._context()),
		run: (command) => {
			brnRunMenuCommand(command, this._target);
		},
	});

	private readonly _openInput = computed<BrnPressInput | null>(() => {
		const state = this.popover.api.state();
		if (state.kind !== 'open' || state.owner.kind !== 'trigger') return null;
		return state.owner.gesture.kind === 'press' ? state.owner.gesture.input : null;
	});
	private readonly _listProgram = brnMenuListProgram<BrnMenuListRef>(this._target.injector);

	public readonly list = computed(() => brnMenuListOf(this._listProgram.state()));
	/** The element a trigger announces: the dialog of a filterable menu, or the element with the menu role. */
	public readonly controlledId = computed(() =>
		this.filter === null ? (this.list()?.id() ?? this.popover.contentId()) : this.popover.contentId(),
	);
	public readonly focusModel: BrnMenuFocusModel = this.filter === null ? 'roving' : 'virtual';
	public readonly filterState = computed(() => brnMenuFilterStateOf(this._program.state()));
	public readonly input = computed(() => brnMenuInputOf(this._program.state()));
	public readonly inputValue = computed(() => brnMenuInputValue(this._program.state()));
	public readonly hiddenItems = computed(() => brnMenuHiddenItems(this._program.state()));
	public readonly highlighted = computed(() => brnMenuHighlighted(this._program.state()));
	public readonly direction = computed<BrnTextDirection>(() => brnMenuDirection(this._program.state()));
	public readonly graceActive = computed(() => brnMenuGraceActive(this._program.state()));

	constructor() {
		this.popover.behavior.use({
			announces: () => true,
			ignoresAdded: () => true,
			announced: (announcement) => {
				this._announced(announcement);
			},
		});
		if (untracked(this.popover.isOpen)) this._opened(untracked(this._openInput));
		this._target.destroyRef.onDestroy(() => {
			this.send({ type: 'destroyed' });
		});
	}

	public send(event: MenuEvent, cause: Event | null = null): BrnMenuResult {
		const before = untracked(this.highlighted);
		const outcome = this._program.send(event);
		const after = untracked(this.highlighted);
		if (after !== before) {
			this._highlights?.reportHighlight({
				item: after?.element ?? null,
				reason: brnMenuReportedReason(untracked(this._program.state), event),
				event: cause,
				label: after?.label() ?? null,
			});
		}
		return outcome.kind === 'stepped' ? outcome.result : BRN_MENU_FREE;
	}

	private _opened(input: BrnPressInput | null): void {
		this.send({ type: 'opened', by: brnMenuOpenedBy(input) });
	}

	private _announced(announcement: BrnPopoverAnnouncement): void {
		if (this._target.destroyRef.destroyed) {
			this.send({ type: 'destroyed' });
			return;
		}
		switch (announcement.type) {
			case 'announce-opened': {
				this._opened(announcement.by === 'hover' ? 'mouse' : untracked(this._openInput));
				return;
			}
			case 'announce-closed': {
				this.send({ type: 'closed' });
				return;
			}
			case 'announce-hidden': {
				this.send({ type: 'hidden' });
				return;
			}
			case 'announce-positioned': {
				return;
			}
		}
	}

	public listRendered(list: BrnMenuListRef): void {
		this._listProgram.send({ type: 'list-rendered', list });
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
			autoHighlight: this.filter === null ? false : untracked(this.filter.autoHighlight),
			highlightItemOnHover: this._options.highlightItemOnHover(),
			orientation: this._options.orientation(),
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
