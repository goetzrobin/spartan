import { Directive, ElementRef, booleanAttribute, computed, inject, input } from '@angular/core';
import type { BrnMs, BrnPointerType } from '@spartan-ng/brain/core';
import { brnBooleanOrTrue, brnMs, brnProgram } from '@spartan-ng/brain/core';
import type { BrnMenuMove, BrnMenuOrientation, BrnMenuRelayed, BrnMenuStore } from '@spartan-ng/brain/menu-next';
import { BrnPopoverGroup } from '@spartan-ng/brain/popover-next';
import { brnMenubarMenuAction, brnMenubarTarget } from './model/brn-menubar-keys';
import { type BrnMenubarEvent, brnMenubarInitial, nextBrnMenubarState } from './model/brn-menubar-model';

export type BrnMenubarInput = BrnPointerType | 'keyboard';

export interface BrnMenubarEntry {
	readonly element: HTMLElement;
	readonly menu: BrnMenuStore;
	disabled(): boolean;
	cooldown(): BrnMs;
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
	public readonly group = new BrnPopoverGroup();
	private readonly _program = brnProgram({
		initial: brnMenubarInitial<BrnMenubarEntry>(),
		update: nextBrnMenubarState<BrnMenubarEntry>,
		run: () => undefined,
	});
	private readonly _entries = computed(() => this._program.state().entries);
	private readonly _active = computed(() => this._program.state().active);

	public readonly hasSubmenuOpen = computed(() => this._entries().some((entry) => entry.menu.popover.isOpen()));
	public readonly tabStop = computed(() => {
		const usable = this._entries().filter((entry) => !entry.disabled());
		const active = this._active();
		if (active !== null && usable.includes(active)) return active;
		return [...usable].sort(inDocumentOrder)[0] ?? null;
	});

	public send(event: BrnMenubarEvent<BrnMenubarEntry>): void {
		this._program.send(event);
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
		target.element.focus();
		if (wasOpen) target.open(null, 'keyboard');
	}

	public switchTo(target: BrnMenubarEntry, input: BrnMenubarInput): void {
		const opens = this.hasSubmenuOpen() || this.group.opensAtOnce(target.cooldown());
		if (!opens || target.menu.popover.isOpen() || target.disabled()) return;
		target.open(null, input);
	}

	public cooldownOf(popover: BrnMenuStore['popover']): BrnMs {
		return (
			this._entries()
				.find((entry) => entry.menu.popover === popover)
				?.cooldown() ?? brnMs(0)
		);
	}

	public menuKey(menu: BrnMenuStore, event: KeyboardEvent): BrnMenuRelayed {
		const entry = this._entries().find((candidate) => candidate.menu === menu);
		const action = brnMenubarMenuAction(event.key, { orientation: this.orientation(), rtl: this.rtl() });
		if (entry === undefined || action === null) return 'unhandled';
		event.preventDefault();
		if (action === 'close') return 'close';
		this.move(entry, action);
		return 'handled';
	}
}
