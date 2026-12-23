import { Directive, ElementRef, Injector, afterNextRender, computed, inject } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { BrnPopover, type BrnTriggerId } from '@spartan-ng/brain/popover-next';
import { brnNavigationMenuFollows, brnNavigationMenuTabbables } from './brn-navigation-menu-placement';
import {
	type BrnNavigationMenuReachCommand,
	brnNavigationMenuInlineTab,
	initialBrnNavigationMenuReach,
	nextBrnNavigationMenuReach,
} from './model/brn-navigation-menu-inline-tab';

interface BrnInlinePanel {
	readonly trigger: BrnTriggerId;
	readonly owner: HTMLElement;
	readonly area: HTMLElement;
}

@Directive({
	host: {
		'(keydown)': 'onKeyDown($event)',
		'(focusin)': 'onFocusIn($event)',
		'(focusout)': 'onFocusOut($event)',
	},
})
export class BrnNavigationMenuInlineTab {
	private readonly _popover = inject(BrnPopover);
	private readonly _injector = inject(Injector);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _reach = brnProgram({
		initial: initialBrnNavigationMenuReach<BrnTriggerId>(),
		update: nextBrnNavigationMenuReach<BrnTriggerId>,
		run: (command: BrnNavigationMenuReachCommand) => {
			this._run(command);
		},
	});
	private readonly _trigger = computed(() => {
		const state = this._popover.api.state();
		return state.kind === 'open' ? state.owner.trigger : null;
	});
	public readonly passed = computed(() => {
		const reach = this._reach.state();
		return reach.kind === 'passed' && reach.panel === this._trigger();
	});

	public inline(): boolean {
		return this._popover.parts.positioner() === null;
	}

	protected onKeyDown(event: KeyboardEvent): void {
		const panel = this._panel();
		if (event.key !== 'Tab' || event.defaultPrevented || panel === null) return;
		const { owner, area } = panel;
		const target = event.target;
		if (!(target instanceof HTMLElement)) return;
		const step = brnNavigationMenuInlineTab({
			from: target,
			shift: event.shiftKey,
			owner,
			panel: brnNavigationMenuTabbables(area),
			between: brnNavigationMenuTabbables(this._element).filter(
				(element) =>
					!area.contains(element) &&
					brnNavigationMenuFollows(owner, element) &&
					brnNavigationMenuFollows(element, area),
			),
		});
		if (step.kind === 'browser') return;
		event.preventDefault();
		event.stopPropagation();
		switch (step.kind) {
			case 'focus': {
				step.target.focus();
				return;
			}
			case 'pass': {
				step.target.focus();
				this._reach.send({ type: 'panel-passed', panel: panel.trigger });
				return;
			}
			case 'reenter': {
				this._reach.send({ type: 'panel-reentered' });
				return;
			}
		}
	}

	protected onFocusIn(event: FocusEvent): void {
		if (event.target === this._panel()?.owner) this._reach.send({ type: 'owner-focused' });
	}

	protected onFocusOut(event: FocusEvent): void {
		const next = event.relatedTarget;
		if (next instanceof Node && this._element.contains(next)) return;
		this._reach.send({ type: 'focus-left-menu' });
	}

	private _panel(): BrnInlinePanel | null {
		const trigger = this._trigger();
		const area = this._popover.parts.hoverArea();
		if (trigger === null || !(area instanceof HTMLElement) || !this.inline()) return null;
		const owner = this._popover.parts.triggerElement(trigger);
		return owner === null ? null : { trigger, owner, area };
	}

	private _run(command: BrnNavigationMenuReachCommand): void {
		switch (command.type) {
			case 'focus-panel-end': {
				const write = () => {
					const area = this._panel()?.area;
					if (area !== undefined) brnNavigationMenuTabbables(area).at(-1)?.focus();
				};
				afterNextRender({ write }, { injector: this._injector });
				return;
			}
		}
	}
}
