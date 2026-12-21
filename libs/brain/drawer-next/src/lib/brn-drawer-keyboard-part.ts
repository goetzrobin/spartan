import { DOCUMENT } from '@angular/common';
import { DestroyRef, Directive, InjectionToken, Injector, NgZone, afterNextRender, inject } from '@angular/core';
import { BrnTimeExecutor, brnProgram, brnPx } from '@spartan-ng/brain/core';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import {
	brnDrawerActiveElement,
	brnDrawerContainedField,
	brnDrawerEventTarget,
	brnDrawerKeyboardFocusTarget,
	brnDrawerKeyboardViewport,
	brnDrawerPageScroll,
} from './brn-drawer-keyboard-dom';
import {
	type BrnDrawerKeyboardRunTarget,
	type BrnDrawerKeyboardTimeCommand,
	type BrnDrawerKeyboardTimer,
	brnRunDrawerKeyboardCommand,
} from './brn-drawer-keyboard-runner';
import { type BrnDrawerRootRef, injectBrnDrawerRoot } from './brn-drawer-token';
import { nextBrnDrawerKeyboardState } from './model/brn-drawer-keyboard';
import {
	type BrnDrawerKeyboardCommand,
	type BrnDrawerKeyboardContext,
	type BrnDrawerKeyboardEvent,
	type BrnDrawerKeyboardState,
	brnInitialDrawerKeyboardState,
} from './model/brn-drawer-keyboard-model';

export type BrnDrawerKeyboardViewportEvent = Extract<
	BrnDrawerKeyboardEvent<HTMLElement>,
	{ type: 'viewport-attached' | 'viewport-detached' | 'touch-started' | 'touch-ended' | 'touch-cancelled' }
>;

export const BRN_DRAWER_KEYBOARD_OBSERVED: unique symbol = Symbol('BrnDrawerKeyboardObserved');

export interface BrnDrawerVirtualKeyboardRef {
	readonly drawer: BrnDrawerRootRef;
	[BRN_DRAWER_KEYBOARD_OBSERVED](event: BrnDrawerKeyboardViewportEvent): boolean;
}

export function injectBrnDrawerOwnKeyboard(drawer: BrnDrawerRootRef): BrnDrawerVirtualKeyboardRef | null {
	const keyboard = inject(BRN_DRAWER_VIRTUAL_KEYBOARD, { optional: true });
	return keyboard !== null && keyboard.drawer === drawer ? keyboard : null;
}

export const BRN_DRAWER_VIRTUAL_KEYBOARD = new InjectionToken<BrnDrawerVirtualKeyboardRef>(
	'BrnDrawerVirtualKeyboardProvider',
);

const CAPTURE: AddEventListenerOptions = { capture: true };
const PASSIVE: AddEventListenerOptions = { capture: true, passive: true };

function brnDrawerAndroid(view: Window): boolean {
	const platform = view.navigator.platform.toLowerCase();
	return platform === 'android' || view.navigator.userAgent.toLowerCase().includes('android');
}

@Directive({
	selector: '[brnDrawerVirtualKeyboardProvider],brn-drawer-virtual-keyboard-provider',
	exportAs: 'brnDrawerVirtualKeyboardProvider',
	providers: [{ provide: BRN_DRAWER_VIRTUAL_KEYBOARD, useExisting: BrnDrawerVirtualKeyboardProvider }],
})
export class BrnDrawerVirtualKeyboardProvider implements BrnDrawerVirtualKeyboardRef {
	public readonly drawer = injectBrnDrawerRoot('VirtualKeyboardProvider');
	private readonly _popover = inject(BrnPopover);
	private readonly _document = inject(DOCUMENT);
	private readonly _view = this._document.defaultView;
	private readonly _injector = inject(Injector);
	private readonly _visual = this._view?.visualViewport ?? null;
	private readonly _time = new BrnTimeExecutor<BrnDrawerKeyboardTimeCommand>({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		finished: (ended) => {
			if (ended.outcome !== 'completed') return;
			this.send({ type: brnDrawerKeyboardTimerEvent(ended.token) });
		},
	});
	private readonly _program = brnProgram<
		BrnDrawerKeyboardState<HTMLElement>,
		BrnDrawerKeyboardEvent<HTMLElement>,
		BrnDrawerKeyboardCommand<HTMLElement>,
		boolean
	>({
		initial: brnInitialDrawerKeyboardState(),
		update: (state, event) => {
			const next = nextBrnDrawerKeyboardState(state, event, this._context());
			return { state: next.state, commands: next.commands, result: next.prevent };
		},
		run: (command) => {
			if (this._target !== null) brnRunDrawerKeyboardCommand(command, this._target);
		},
	});
	public readonly state = this._program.state;

	private readonly _target: BrnDrawerKeyboardRunTarget | null =
		this._view === null
			? null
			: {
					view: this._view,
					time: this._time,
					afterRender: (read) => {
						afterNextRender({ read }, { injector: this._injector });
					},
					listen: () => {
						this._listen(true);
					},
					unlisten: () => {
						this._listen(false);
					},
					send: (event) => {
						this.send(event);
					},
				};

	constructor() {
		this._popover.behavior.use({
			announced: (announcement) => {
				switch (announcement.type) {
					case 'announce-opened': {
						this.send({ type: 'opened' });
						return;
					}
					case 'announce-closed': {
						this.send({ type: 'closed' });
						return;
					}
					case 'announce-hidden': {
						return;
					}
				}
			},
		});
		inject(DestroyRef).onDestroy(() => {
			this.send({ type: 'provider-destroyed' });
		});
	}

	private readonly _focus = (event: FocusEvent): void => {
		this.send({ type: 'focused', target: brnDrawerFocusedTarget(event) });
	};
	private readonly _focusIn = (event: FocusEvent): void => {
		const root = this._root();
		const field = root === null ? null : brnDrawerContainedField(root, brnDrawerEventTarget(event));
		this.send({ type: 'focus-entered', field, viewport: this._viewport() });
	};
	private readonly _focusOut = (event: FocusEvent): void => {
		const root = this._root();
		const related = root === null ? { kind: 'none' as const } : brnDrawerKeyboardFocusTarget(root, event.relatedTarget);
		this.send({ type: 'focus-left', related, viewport: this._viewport() });
	};
	private readonly _viewportChanged = (): void => {
		const root = this._root();
		const active = root === null ? null : brnDrawerContainedField(root, brnDrawerActiveElement(this._document));
		this.send({ type: 'viewport-changed', active });
	};
	private readonly _scrolled = (): void => {
		if (this._view === null) return;
		this.send({ type: 'page-scrolled', scroll: brnDrawerPageScroll(this._view), viewport: this._viewport() });
	};
	private readonly _pressed = (): void => {
		this.send({ type: 'pointer-pressed' });
	};
	private readonly _touchMoved = (event: TouchEvent): void => {
		const touch = event.touches.item(0);
		if (touch !== null) this.send({ type: 'touch-moved', x: brnPx(touch.clientX), y: brnPx(touch.clientY) });
	};

	[BRN_DRAWER_KEYBOARD_OBSERVED](event: BrnDrawerKeyboardViewportEvent): boolean {
		return this.send(event);
	}

	private send(event: BrnDrawerKeyboardEvent<HTMLElement>): boolean {
		const outcome = this._program.send(event);
		return outcome.kind === 'stepped' && outcome.result;
	}

	private _context(): BrnDrawerKeyboardContext {
		return {
			open: this._popover.isOpen(),
			modal: this._popover.activeModal() === true,
			nestedOpen: this.drawer.nestedCount() > 0,
			android: this._view !== null && brnDrawerAndroid(this._view),
		};
	}

	private _root(): HTMLElement | null {
		const state = this._program.state();
		return state.kind === 'inactive' ? null : state.root;
	}

	private _viewport() {
		return this._view === null ? ({ kind: 'unavailable' } as const) : brnDrawerKeyboardViewport(this._view);
	}

	private _listen(on: boolean): void {
		const view = this._view;
		if (view === null) return;
		if (on) {
			this._visual?.addEventListener('resize', this._viewportChanged);
			this._visual?.addEventListener('scroll', this._viewportChanged);
			if (this._visual !== null) view.addEventListener('resize', this._viewportChanged);
			this._document.addEventListener('focus', this._focus, CAPTURE);
			this._document.addEventListener('focusin', this._focusIn, CAPTURE);
			this._document.addEventListener('focusout', this._focusOut, CAPTURE);
			view.addEventListener('scroll', this._scrolled);
			this._document.addEventListener('pointerdown', this._pressed, CAPTURE);
			view.addEventListener('touchmove', this._touchMoved, PASSIVE);
			return;
		}
		this._visual?.removeEventListener('resize', this._viewportChanged);
		this._visual?.removeEventListener('scroll', this._viewportChanged);
		view.removeEventListener('resize', this._viewportChanged);
		this._document.removeEventListener('focus', this._focus, CAPTURE);
		this._document.removeEventListener('focusin', this._focusIn, CAPTURE);
		this._document.removeEventListener('focusout', this._focusOut, CAPTURE);
		view.removeEventListener('scroll', this._scrolled);
		this._document.removeEventListener('pointerdown', this._pressed, CAPTURE);
		view.removeEventListener('touchmove', this._touchMoved, PASSIVE);
	}
}

function brnDrawerFocusedTarget(event: FocusEvent): HTMLElement | null {
	const target = brnDrawerEventTarget(event);
	return target instanceof HTMLElement ? target : null;
}

function brnDrawerKeyboardTimerEvent(
	token: BrnDrawerKeyboardTimer,
): Extract<
	BrnDrawerKeyboardEvent<HTMLElement>,
	{ type: 'frame-elapsed' | 'realign-elapsed' | 'tap-focus-timer-elapsed' }
>['type'] {
	switch (token) {
		case 'align': {
			return 'frame-elapsed';
		}
		case 'realign': {
			return 'realign-elapsed';
		}
		case 'tap-focus': {
			return 'tap-focus-timer-elapsed';
		}
	}
}
