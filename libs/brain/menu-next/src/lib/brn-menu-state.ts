import { ElementRef, Injectable, type Injector, afterNextRender, inject, signal } from '@angular/core';
import { type BrnTextDirection, brnMs } from '@spartan-ng/brain/core';
import { BrnPopover, type BrnReleaseTiming } from '@spartan-ng/brain/popover-next';
import { brnInDocumentOrder, brnMenuReleasedOnHighlight, brnRevealInList, brnVisible } from './brn-menu-reveal';
import {
	type BrnMenuEdge,
	type BrnMenuItemFocusability,
	type BrnMenuMove,
	type BrnMenuOrientation,
	brnMenuEntryIndex,
	brnMenuNextFocusable,
	brnMenuReachable,
} from './model/brn-menu-navigation';
import {
	type BrnPoint,
	type BrnPolygonSide,
	brnPointInPolygon,
	brnSafePolygon,
	brnSideOf,
} from './model/brn-menu-safe-polygon';
import { BRN_TYPEAHEAD_IDLE, type BrnTypeaheadState, brnIsTyping, brnTypeahead } from './model/brn-menu-typeahead';

export const BRN_SAFE_POLYGON_REST_MS = 100;

export interface BrnSubmenuControl {
	readonly state: BrnMenuState;
	open(highlight: 'first' | null, cause: Event): void;
	pointerRested(): void;
}

export type { BrnMenuItemFocusability };

export interface BrnMenuItemRef {
	readonly element: HTMLElement;
	focusability(): BrnMenuItemFocusability;
	label(): string | null;
	submenu(): BrnSubmenuControl | null;
}

export interface BrnMenuOptions {
	loopFocus(): boolean;
	orientation(): BrnMenuOrientation;
	highlightItemOnHover(): boolean;
	disabled(): boolean;
}

interface BrnMenuGrace {
	readonly polygon: readonly BrnPoint[];
	readonly side: BrnPolygonSide;
	timer: ReturnType<typeof setTimeout> | null;
}

@Injectable()
export class BrnMenuState {
	public readonly popover = inject(BrnPopover);
	public readonly direction = signal<BrnTextDirection>('ltr');
	public readonly highlighted = signal<BrnMenuItemRef | null>(null);
	public readonly content = signal<HTMLElement | null>(null);
	private readonly _host: Node = inject<ElementRef<Node>>(ElementRef).nativeElement;
	public parent: BrnMenuState | null = null;
	private _items: BrnMenuItemRef[] = [];
	private readonly _children = new Set<BrnMenuState>();
	private _typeahead: BrnTypeaheadState = BRN_TYPEAHEAD_IDLE;
	private _pendingHighlight: 'first' | 'last' | 'none' | null = null;
	private _grace: BrnMenuGrace | null = null;
	private _options: BrnMenuOptions & { skipDisabled(): boolean } = {
		loopFocus: () => true,
		orientation: () => 'vertical',
		highlightItemOnHover: () => true,
		disabled: () => false,
		skipDisabled: () => false,
	};

	public closeDelay: () => number = () => 0;
	public directionSource: () => Element | null = () =>
		this.popover.parts.triggerElement(null) ?? (this._host instanceof Element ? this._host : this._host.parentElement);
	public keyFallback: (event: KeyboardEvent) => void = () => undefined;

	public configure(options: BrnMenuOptions): void {
		this._options = { ...options, skipDisabled: this._options.skipDisabled };
	}

	public skipDisabledFrom(source: () => boolean): void {
		this._options = { ...this._options, skipDisabled: source };
	}

	public skipsDisabled(): boolean {
		return this.parent?.skipsDisabled() ?? this._options.skipDisabled();
	}

	public orientation(): BrnMenuOrientation {
		return this._options.orientation();
	}

	public disabled(): boolean {
		return this._options.disabled();
	}

	public loopFocus(): boolean {
		return this._options.loopFocus();
	}

	public highlightItemOnHover(): boolean {
		return this._options.highlightItemOnHover();
	}

	public root(): BrnMenuState {
		return this.parent?.root() ?? this;
	}

	public attach(parent: BrnMenuState): () => void {
		this.parent = parent;
		parent._children.add(this);
		return () => {
			parent._children.delete(this);
		};
	}

	public register(item: BrnMenuItemRef): () => void {
		this._items.push(item);
		return () => {
			this._items = this._items.filter((other) => other !== item);
			if (this.highlighted() === item) this.highlighted.set(null);
		};
	}

	public items(): BrnMenuItemRef[] {
		return this._items.filter((item) => brnVisible(item.element)).sort(brnInDocumentOrder);
	}

	public itemAt(node: EventTarget | null): BrnMenuItemRef | null {
		if (!(node instanceof Node)) return null;
		return this._items.find((item) => item.element.contains(node)) ?? null;
	}

	public setHighlighted(item: BrnMenuItemRef): void {
		this.highlighted.set(item);
		for (const child of this._children) {
			if (child === item.submenu()?.state || !brnMenuReleasedOnHighlight(child.popover.api.state())) continue;
			child.parentReleased({ kind: 'after-delay', closeDelay: brnMs(child.closeDelay()) });
		}
	}

	public clearHighlighted(item: BrnMenuItemRef): void {
		if (this.highlighted() === item) this.highlighted.set(null);
	}

	public move(move: BrnMenuMove): void {
		const items = this.items();
		const current = this.highlighted();
		const index = brnMenuNextFocusable(
			items.map((item) =>
				brnMenuReachable(item.focusability(), this.skipsDisabled() ? 'arrow-skipping-disabled' : 'arrow'),
			),
			current === null ? -1 : items.indexOf(current),
			move,
			this.loopFocus(),
		);
		items[index]?.element.focus();
	}

	public enter(edge: BrnMenuEdge): void {
		const items = this.items();
		const item =
			items[
				brnMenuEntryIndex(
					items.map((entry) => brnMenuReachable(entry.focusability(), 'entry')),
					edge,
				)
			];
		if (item === undefined) {
			this.focusContent();
			return;
		}
		item.element.focus({ preventScroll: true });
		brnRevealInList(this.content(), item.element);
	}

	public type(key: string): void {
		const items = this.items();
		const current = this.highlighted();
		const labels = items.map((item) => (brnMenuReachable(item.focusability(), 'typeahead') ? item.label() : null));
		const active = current === null ? -1 : items.indexOf(current);
		const step = brnTypeahead(this._typeahead, key, performance.now(), labels, active);
		this._typeahead = step.state;
		items[step.match]?.element.focus();
	}

	public isTyping(): boolean {
		return brnIsTyping(this._typeahead, performance.now());
	}

	public focusContent(): void {
		this.content()?.focus({ preventScroll: true });
	}

	public highlightOnOpen(highlight: BrnMenuEdge | null): void {
		this._pendingHighlight = highlight ?? 'none';
	}

	public contentCreated(injector: Injector): void {
		this._pendingHighlight ??= 'none';
		this.readDirection();
		this.highlightAfterRender(injector);
	}

	public readDirection(): void {
		const source = this.parent?.content() ?? this.directionSource();
		if (source !== null) this.direction.set(getComputedStyle(source).direction === 'rtl' ? 'rtl' : 'ltr');
	}

	public highlightAfterRender(injector: Injector): void {
		afterNextRender(
			{
				read: () => {
					const pending = this._pendingHighlight;
					this._pendingHighlight = null;
					this._typeahead = BRN_TYPEAHEAD_IDLE;
					if (pending === null || !this.popover.isOpen()) return;
					if (pending !== 'none') this.enter(pending);
					else if (this.highlighted() !== null) this.focusContent();
				},
			},
			{ injector },
		);
	}

	public closeTree(cause: Event): void {
		this.root()._close({ type: 'close-press' }, cause);
	}

	public pressItem(cause: Event): void {
		this.root()._close({ type: 'item-press' }, cause);
	}

	private _close(event: { type: 'close-press' | 'item-press' | 'parent-item-press' }, cause: Event): void {
		if (event.type === 'close-press') this.closeChildren();
		else for (const child of this._children) child._close({ type: 'parent-item-press' }, cause);
		this.popover.send(event, cause);
	}

	public closeChildren(): void {
		for (const child of this._children) child.parentReleased({ kind: 'now' });
	}

	public parentReleased(timing: BrnReleaseTiming): void {
		this.closeChildren();
		this.popover.send({ type: 'parent-released', timing });
	}

	public closeSelf(cause: Event): void {
		this.closeChildren();
		this.popover.send({ type: 'close-press' }, cause);
	}

	public tabOut(backward: boolean): void {
		const root = this.root();
		root.closeChildren();
		const hasTrigger = root.popover.parts.triggerElements().length > 0;
		if (!backward && hasTrigger) {
			root.popover.send({ type: 'focus-guard', guard: 'after-popup' });
			return;
		}
		root.popover.send({ type: 'focus-guard', guard: 'before-popup' });
		root.popover.send({ type: 'focus-out' });
	}

	public startGrace(exit: BrnPoint, trigger: HTMLElement, submenu: BrnMenuState): void {
		const target = submenu.content();
		this.endGrace();
		if (target === null) return;
		const box = target.getBoundingClientRect();
		const side = brnSideOf(trigger.getBoundingClientRect(), box);
		this._grace = { polygon: brnSafePolygon(exit, box, side), side, timer: null };
	}

	public inGrace(point: BrnPoint, item: BrnMenuItemRef | null): boolean {
		const grace = this._grace;
		if (grace === null) return false;
		if (grace.timer !== null) clearTimeout(grace.timer);
		if (!brnPointInPolygon(point, grace.polygon)) {
			this._grace = null;
			return false;
		}
		grace.timer = setTimeout(() => {
			if (this._grace !== grace) return;
			this._grace = null;
			if (!item?.element.matches(':hover')) return;
			item.element.focus({ preventScroll: true });
			item.submenu()?.pointerRested();
		}, BRN_SAFE_POLYGON_REST_MS);
		return true;
	}

	public endGrace(): void {
		const timer = this._grace?.timer ?? null;
		if (timer !== null) clearTimeout(timer);
		this._grace = null;
	}
}
