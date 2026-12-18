import { Directive, ElementRef, booleanAttribute, computed, inject, input, signal } from '@angular/core';
import type { BrnPointerType } from '@spartan-ng/brain/core';
import { brnBooleanOrTrue } from '@spartan-ng/brain/core';
import type { BrnMenuMove, BrnMenuOrientation, BrnMenuState } from '@spartan-ng/brain/menu-next';
import { brnMenubarMenuAction, brnMenubarTarget } from './model/brn-menubar-keys';

export type BrnMenubarInput = BrnPointerType | 'keyboard';

export interface BrnMenubarEntry {
	readonly element: HTMLElement;
	readonly menu: BrnMenuState;
	disabled(): boolean;
	open(highlight: 'first' | 'last' | null, input: BrnMenubarInput): void;
}

function orientationInput(value: unknown): BrnMenuOrientation {
	if (value === 'vertical' || value === 'horizontal') return value;
	throw new Error(
		`BrnMenubar: orientation must be one of vertical, horizontal, got "${String(value)}". ` +
			'The menubar moves focus along one of these axes. ' +
			'Fix: set `orientation` to `vertical` or `horizontal`.',
	);
}

function inDocumentOrder(a: BrnMenubarEntry, b: BrnMenubarEntry): number {
	return a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

@Directive({
	selector: '[brnMenubar],brn-menubar',
	exportAs: 'brnMenubar',
	host: {
		role: 'menubar',
		'[attr.aria-orientation]': 'orientation()',
		'[attr.data-orientation]': 'orientation()',
		'[attr.data-has-submenu-open]': 'hasSubmenuOpen() ? "" : null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
	},
})
export class BrnMenubar {
	public readonly orientation = input<BrnMenuOrientation, unknown>('horizontal', { transform: orientationInput });
	public readonly loopFocus = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _entries = signal<readonly BrnMenubarEntry[]>([]);
	private readonly _active = signal<BrnMenubarEntry | null>(null);

	public readonly hasSubmenuOpen = computed(() => this._entries().some((entry) => entry.menu.popover.isOpen()));
	public readonly tabStop = computed(() => {
		const usable = this._entries().filter((entry) => !entry.disabled());
		const active = this._active();
		if (active !== null && usable.includes(active)) return active;
		return [...usable].sort(inDocumentOrder)[0] ?? null;
	});

	public register(entry: BrnMenubarEntry): () => void {
		this._entries.update((entries) => [...entries, entry]);
		return () => {
			this._entries.update((entries) => entries.filter((other) => other !== entry));
			if (this._active() === entry) this._active.set(null);
		};
	}

	public setActive(entry: BrnMenubarEntry): void {
		this._active.set(entry);
	}

	public rtl(): boolean {
		return getComputedStyle(this.element).direction === 'rtl';
	}

	public move(from: BrnMenubarEntry, move: BrnMenuMove): void {
		const entries = [...this._entries()].sort(inDocumentOrder);
		const index = brnMenubarTarget(
			entries.map((entry) => entry.disabled()),
			entries.indexOf(from),
			move,
			this.loopFocus(),
		);
		const target = entries[index];
		if (target === undefined || target === from) return;
		const wasOpen = this.hasSubmenuOpen();
		if (wasOpen) this._closeOthers(target);
		target.element.focus();
		if (wasOpen) target.open(null, 'keyboard');
	}

	public switchTo(target: BrnMenubarEntry, input: BrnMenubarInput): void {
		if (!this.hasSubmenuOpen() || target.menu.popover.isOpen() || target.disabled()) return;
		this._closeOthers(target);
		target.open(null, input);
	}

	public menuKey(entry: BrnMenubarEntry, event: KeyboardEvent): void {
		const action = brnMenubarMenuAction(event.key, { orientation: this.orientation(), rtl: this.rtl() });
		if (action === null) return;
		event.preventDefault();
		if (action === 'close') entry.menu.closeTree(event);
		else this.move(entry, action);
	}

	private _closeOthers(keep: BrnMenubarEntry): void {
		for (const entry of this._entries()) {
			if (entry === keep || !entry.menu.popover.isOpen()) continue;
			entry.menu.closeChildren();
			entry.menu.popover.send({ type: 'focus-out' });
		}
	}
}
