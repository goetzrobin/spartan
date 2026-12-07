import { Injectable, type Injector, afterNextRender, inject, signal } from '@angular/core';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { brnRevealInList } from './brn-menu-reveal';
import {
	type BrnMenuMove,
	type BrnMenuOrientation,
	brnMenuEntryIndex,
	brnMenuNextIndex,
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
	open(highlight: 'first' | null): void;
	pointerRested(): void;
}

export interface BrnMenuItemRef {
	readonly element: HTMLElement;
	disabled(): boolean;
	label(): string | null;
	submenu(): BrnSubmenuControl | null;
}

export interface BrnMenuOptions {
	loopFocus(): boolean;
	orientation(): BrnMenuOrientation;
	highlightItemOnHover(): boolean;
}

interface BrnMenuGrace {
	readonly polygon: readonly BrnPoint[];
	readonly side: BrnPolygonSide;
	timer: ReturnType<typeof setTimeout> | null;
}

function visible(element: HTMLElement): boolean {
	return typeof element.checkVisibility !== 'function' || element.checkVisibility();
}

function inDocumentOrder(a: BrnMenuItemRef, b: BrnMenuItemRef): number {
	return a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

@Injectable()
export class BrnMenuState {
	public readonly popover = inject(BrnPopover);
	public readonly direction = signal<'ltr' | 'rtl'>('ltr');
	public readonly highlighted = signal<BrnMenuItemRef | null>(null);
	public readonly content = signal<HTMLElement | null>(null);
	public parent: BrnMenuState | null = null;
	private _items: BrnMenuItemRef[] = [];
	private readonly _children = new Set<BrnMenuState>();
	private _typeahead: BrnTypeaheadState = BRN_TYPEAHEAD_IDLE;
	private _pendingHighlight: 'first' | 'last' | 'none' | null = null;
	private _grace: BrnMenuGrace | null = null;
	private _options: BrnMenuOptions = {
		loopFocus: () => true,
		orientation: () => 'vertical',
		highlightItemOnHover: () => true,
	};

	public closeDelay: () => number = () => 0;
	public directionSource: () => Element | null = () => this.popover.parts.triggerElement(null);
	public keyFallback: (event: KeyboardEvent) => void = () => undefined;

	public configure(options: BrnMenuOptions): void {
		this._options = options;
	}

	public orientation(): BrnMenuOrientation {
		return this._options.orientation();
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
		return this._items.filter((item) => visible(item.element)).sort(inDocumentOrder);
	}

	public itemAt(node: EventTarget | null): BrnMenuItemRef | null {
		if (!(node instanceof Node)) return null;
		return this._items.find((item) => item.element.contains(node)) ?? null;
	}

	public setHighlighted(item: BrnMenuItemRef): void {
		this.highlighted.set(item);
		for (const child of this._children) {
			if (item.submenu()?.state !== child) child.closeFromParent();
		}
	}

	public clearHighlighted(item: BrnMenuItemRef): void {
		if (this.highlighted() === item) this.highlighted.set(null);
	}

	public move(move: BrnMenuMove): void {
		const items = this.items();
		const current = this.highlighted();
		const index = brnMenuNextIndex(
			items.length,
			current === null ? -1 : items.indexOf(current),
			move,
			this.loopFocus(),
		);
		items[index]?.element.focus();
	}

	public entryItem(edge: 'first' | 'last'): BrnMenuItemRef | null {
		const items = this.items();
		const index = brnMenuEntryIndex(
			items.map((item) => item.disabled()),
			edge,
		);
		return items[index] ?? null;
	}

	public enter(edge: 'first' | 'last'): void {
		const item = this.entryItem(edge);
		if (item === null) {
			this.focusContent();
			return;
		}
		item.element.focus({ preventScroll: true });
		brnRevealInList(this.content(), item.element);
	}

	public initialFocus(): HTMLElement | true {
		const pending = this._pendingHighlight;
		if (pending !== 'first' && pending !== 'last') return true;
		return this.entryItem(pending)?.element ?? true;
	}

	public type(key: string): void {
		const items = this.items();
		const current = this.highlighted();
		const labels = items.map((item) => (item.element.matches(':disabled') ? null : item.label()));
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

	public highlightOnOpen(highlight: 'first' | 'last' | null): void {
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

	public closeTree(): void {
		const root = this.root();
		root.closeChildren();
		root.popover.send({ type: 'close-press' });
	}

	public closeChildren(): void {
		for (const child of this._children) child.closeFromParent(0);
	}

	public closeFromParent(delay = this.closeDelay()): void {
		this.closeChildren();
		const state = this.popover.api.state();
		const following = state.kind === 'open' && state.mode.kind === 'hovering';
		if (state.kind !== 'open' || following) {
			this.popover.send({ type: 'hover-leave', closeDelay: delay });
			return;
		}
		this.popover.send({ type: 'focus-out' });
	}

	public closeSelf(): void {
		this.closeChildren();
		this.popover.send({ type: 'close-press' });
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
