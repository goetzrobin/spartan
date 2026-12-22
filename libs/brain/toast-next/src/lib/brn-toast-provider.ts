import {
	DOCUMENT,
	DestroyRef,
	Directive,
	NgZone,
	type OnInit,
	computed,
	inject,
	input,
	numberAttribute,
	untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BrnIds, brnMs, brnProgram } from '@spartan-ng/brain/core';
import { type BrnToastManager, type BrnToastManagerAction, brnCreateToastManager } from './brn-toast-manager';
import {
	type BrnToastAddOptions,
	type BrnToastPromiseOptions,
	type BrnToastUpdateOptions,
	type BrnToastUpdater,
	brnToastAddChanges,
	brnToastTimeoutChange,
	brnToastUpdateChanges,
} from './brn-toast-options';
import { BrnToastRunner } from './brn-toast-runner';
import { brnToastExpanded, brnToastFocused, brnToastList, brnToastPlacements } from './model/brn-toast-derived';
import {
	BRN_TOAST_FOCUS_NONE,
	type BrnToastFocusCommand,
	type BrnToastFocusEvent,
	type BrnToastFocusState,
	type BrnToastPressFocus,
	brnToastFocusOrigin,
	brnToastFocusUpdate,
} from './model/brn-toast-focus';
import {
	type BrnToastCommand,
	type BrnToastContext,
	type BrnToastEvent,
	type BrnToastState,
	brnInitialToastState,
} from './model/brn-toast-model';
import { brnToastUpdate } from './model/brn-toast-steps';

@Directive({
	selector: '[brnToastProvider],brn-toast-provider',
	exportAs: 'brnToastProvider',
})
export class BrnToastProvider<Data = unknown> implements OnInit {
	private readonly _document = inject(DOCUMENT);
	private readonly _destroyRef = inject(DestroyRef);

	public readonly timeout = input(5000, { transform: numberAttribute });
	public readonly limit = input(3, { transform: numberAttribute });
	public readonly toastManager = input<BrnToastManager<Data> | null>(null);

	public readonly ownerId = inject(BrnIds).next('brn-toast-provider-');
	public readonly manager = brnCreateToastManager<Data>();

	private readonly _runner = new BrnToastRunner<Data>({
		destroyRef: this._destroyRef,
		zone: inject(NgZone),
		elapsed: (token) => {
			this.send({ type: 'timer-elapsed', token, at: this.now() });
		},
		entered: (id) => {
			this.send({ type: 'enter-finished', id });
		},
		measured: (id, height) => {
			this.send({ type: 'toast-measured', id, height });
		},
		exited: (id) => {
			this.send({ type: 'exit-finished', id, at: this.now() });
		},
		derived: (id, basis, derive, update) => {
			this.send({ type: 'toast-derived', id, basis, derive, ...update, at: this.now() });
		},
		rootElement: (id) => this.rootElement(id),
		viewportElement: () => this.viewportElement(),
		activeElement: () => this._document.activeElement,
		restoreFocus: () => this.restoreFocus(),
		noCandidateLeft: () => {
			this._focus.send({ type: 'no-candidate-left' });
		},
		closeObserved: (observation, closed, candidates) => {
			this._focus.send({ type: 'close-observed', observation, closed, candidates });
		},
	});

	private readonly _program = brnProgram<BrnToastState<Data>, BrnToastEvent<Data>, BrnToastCommand<Data>, null>({
		initial: brnInitialToastState<Data>(true),
		update: (state, event) => ({
			...brnToastUpdate(
				state,
				event,
				untracked(() => this.context()),
			),
			result: null,
		}),
		run: (command) => {
			this._runner.run(command);
		},
	});

	private readonly _focus = brnProgram<
		BrnToastFocusState<HTMLElement>,
		BrnToastFocusEvent<HTMLElement>,
		BrnToastFocusCommand<HTMLElement>,
		null
	>({
		initial: BRN_TOAST_FOCUS_NONE,
		update: (state, event) => ({ ...brnToastFocusUpdate(state, event), result: null }),
		run: (command) => {
			this._runFocus(command);
		},
	});

	public readonly state = this._program.state;
	public readonly toasts = computed(() => brnToastList(this.state()));
	public readonly expanded = computed(() => brnToastExpanded(this.state()));
	public readonly focused = computed(() => brnToastFocused(this.state()));
	public readonly placements = computed(() => brnToastPlacements(this.state(), this.context()));
	public readonly focusOrigin = computed(() => brnToastFocusOrigin(this._focus.state()));
	public readonly empty = computed(() => this.toasts().length === 0);

	constructor() {
		this.manager.actions.pipe(takeUntilDestroyed()).subscribe((action) => {
			this._apply(action);
		});
		this._destroyRef.onDestroy(() => {
			this.send({ type: 'destroyed' });
		});
	}

	ngOnInit(): void {
		this.toastManager()
			?.actions.pipe(takeUntilDestroyed(this._destroyRef))
			.subscribe((action) => {
				this._apply(action);
			});
	}

	public context(): BrnToastContext {
		return { timeout: brnMs(this.timeout()), limit: this.limit() };
	}

	public now() {
		return brnMs(performance.now());
	}

	public send(event: BrnToastEvent<Data>): void {
		this._program.send(event);
	}

	public add(options: BrnToastAddOptions<Data>): string {
		return this.manager.add(options);
	}

	public close(id?: string): void {
		this.manager.close(id);
	}

	public update(id: string, options: BrnToastUpdateOptions<Data> | BrnToastUpdater<Data>): void {
		this.manager.update(id, options);
	}

	public promise<Value>(promise: Promise<Value>, options: BrnToastPromiseOptions<Value, Data>): Promise<Value> {
		return this.manager.promise(promise, options);
	}

	public enteredByF6(origin: HTMLElement): void {
		this._focus.send({ type: 'entered-by-f6', origin });
	}

	public viewportPressed(focus: BrnToastPressFocus<HTMLElement>): void {
		this._focus.send({ type: 'viewport-pressed', focus });
	}

	public rootElement(id: string): HTMLElement | null {
		return this._document.querySelector<HTMLElement>(
			`[data-brn-toast-owner="${CSS.escape(this.ownerId)}"][data-brn-toast-id="${CSS.escape(id)}"]`,
		);
	}

	public viewportElement(): HTMLElement | null {
		return this._document.querySelector<HTMLElement>(`[data-brn-toast-viewport="${CSS.escape(this.ownerId)}"]`);
	}

	public restoreFocus(): boolean {
		const origin = this.focusOrigin();
		return origin !== null && this._restoreF6Origin(origin);
	}

	private _restoreF6Origin(origin: HTMLElement): boolean {
		if (!origin.isConnected) return false;
		this._returnFocusTo(origin);
		const restored = !(this.viewportElement()?.contains(this._document.activeElement) ?? false);
		if (restored) this._focus.send({ type: 'focus-restored' });
		return restored;
	}

	private _runFocus(command: BrnToastFocusCommand<HTMLElement>): void {
		switch (command.type) {
			case 'focus-next': {
				this._runner.focusNext(command.closed, command.candidates);
				return;
			}
			case 'return-focus': {
				this._returnFocusTo(command.origin);
				return;
			}
			case 'restore-f6-origin': {
				this._restoreF6Origin(command.origin);
				return;
			}
		}
	}

	private _returnFocusTo(origin: HTMLElement): void {
		const active = this._document.activeElement;
		if (origin === this._document.body) {
			if (active instanceof HTMLElement) active.blur();
		} else {
			origin.focus({ preventScroll: true });
		}
	}

	private _apply(action: BrnToastManagerAction<Data>): void {
		switch (action.kind) {
			case 'add': {
				this.send({ type: 'toast-added', id: action.id, changes: brnToastAddChanges(action.options), at: this.now() });
				return;
			}
			case 'close': {
				this.send({ type: 'toast-closed', id: action.id, at: this.now() });
				return;
			}
			case 'update': {
				this._update(action.id, action.options);
				return;
			}
			case 'settle': {
				this.send({
					type: 'promise-settled',
					id: action.id,
					outcome: action.outcome,
					changes: brnToastUpdateChanges(action.options),
					timeout: brnToastAddChanges(action.options).timeout ?? null,
					at: this.now(),
				});
				return;
			}
		}
	}

	private _update(id: string, options: BrnToastUpdateOptions<Data> | BrnToastUpdater<Data>): void {
		if (typeof options === 'function') {
			this.send({
				type: 'toast-update-requested',
				id,
				derive: (toast) => {
					const resolved = options(toast);
					return { changes: brnToastUpdateChanges(resolved), timeout: brnToastTimeoutChange(resolved) };
				},
			});
			return;
		}
		this.send({
			type: 'toast-updated',
			id,
			changes: brnToastUpdateChanges(options),
			timeout: brnToastTimeoutChange(options),
			at: this.now(),
		});
	}
}

export function injectBrnToastProvider<Data = unknown>(part: string): BrnToastProvider<Data> {
	const provider = inject<BrnToastProvider<Data>>(BrnToastProvider, { optional: true });
	if (provider === null) {
		throw new Error(
			`${part}: it is not inside a toast provider. ` +
				'A toast part reads its toasts from the nearest BrnToastProvider. ' +
				'Fix: put the part inside an element with `brnToastProvider`.',
		);
	}
	return provider;
}
