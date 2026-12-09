import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	HOST_TAG_NAME,
	inject,
	input,
	numberAttribute,
	type OnChanges,
	Renderer2,
	type Signal,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { BrnIds, brnProgram } from '@spartan-ng/brain/core';
import { BrnButtonAnnouncer } from './brn-button-announcer';
import { brnApplyAction, brnDispatchClick, brnIsLink, brnPointerTypeOf } from './brn-button-dom';
import {
	brnButtonActivation,
	type BrnButtonKeyDecision,
	brnButtonKeyDown,
	type BrnButtonKeyHost,
	brnButtonKeyUp,
	brnButtonPointerDown,
} from './model/brn-button-keys';
import {
	BRN_BUTTON_INITIAL_STATE,
	type BrnButtonAriaDisabledSourceKind,
	type BrnButtonCommand,
	type BrnButtonDecision,
	type BrnButtonEvent,
	type BrnButtonInputs,
	type BrnButtonSourceKind,
	type BrnButtonState,
} from './model/brn-button-model';
import { nextBrnButtonState } from './model/brn-button-update';
import {
	brnButtonDisabling,
	brnButtonHost,
	brnButtonMarks,
	brnButtonNativeByDefault,
	type BrnButtonType,
} from './model/brn-button-views';

const ID_PREFIX = 'brn-button-';
const ARIA_DISABLED_KINDS: readonly BrnButtonSourceKind[] = ['announced', 'announced-and-styled'];
const DISABLED_KINDS: readonly BrnButtonSourceKind[] = ['disabled'];

function tabIndexAttribute(value: unknown): number | null {
	return value === null || value === undefined || value === '' ? null : numberAttribute(value, 0);
}

@Directive({
	selector: '[brnButton]',
	exportAs: 'brnButton',
	host: {
		'[attr.type]': '_marks().type',
		'[attr.role]': '_marks().role',
		'[attr.tabindex]': '_marks().tabIndex',
		'[attr.disabled]': '_marks().disabled',
		'[attr.aria-disabled]': '_marks().ariaDisabled',
		'[attr.data-disabled]': '_marks().dataDisabled',
		'[attr.data-pending]': '_marks().pending',
		'[attr.data-hover]': '_marks().hover',
		'[attr.data-press]': '_marks().press',
		'[attr.data-focus-visible]': '_marks().focusVisible',
		'(pointerenter)': '_pointerEntered($event)',
		'(pointerleave)': '_send({ type: "pointer-left" })',
		'(pointerup)': '_pointerReleased($event)',
		'(pointercancel)': '_pointerReleased($event)',
		'(focus)': '_focused($event)',
		'(blur)': '_send({ type: "blurred" })',
		'(keydown)': '_keyDown($event)',
		'(keyup)': '_keyUp($event)',
	},
})
export class BrnButton implements OnChanges {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _tagName = inject(HOST_TAG_NAME);
	private readonly _ids = inject(BrnIds);
	private readonly _announcer = inject(BrnButtonAnnouncer);
	private readonly _program = brnProgram<BrnButtonState, BrnButtonEvent, BrnButtonCommand, BrnButtonDecision>({
		initial: BRN_BUTTON_INITIAL_STATE,
		update: (state, event) =>
			nextBrnButtonState(
				state,
				event,
				untracked(() => this._inputs()),
			),
		run: () => {
			this._announce();
		},
	});

	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly focusableWhenDisabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly nativeButton = input<boolean, unknown>(brnButtonNativeByDefault(this._tagName), {
		transform: booleanAttribute,
	});
	public readonly pending = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly type = input<BrnButtonType>('button');
	public readonly tabIndex = input<number | null, unknown>(null, { alias: 'tabindex', transform: tabIndexAttribute });

	public readonly state = this._program.state;
	public readonly host = computed(() => brnButtonHost(this._tagName, this.nativeButton()));
	public readonly isPending = computed(() => this._marks().pending !== null);
	public readonly disabling = computed(() => brnButtonDisabling(this.state(), this._inputs()));
	private readonly _inputs: Signal<BrnButtonInputs> = computed(() => ({
		disabled: this.disabled(),
		focusableWhenDisabled: this.focusableWhenDisabled(),
	}));
	protected readonly _marks = computed(() =>
		brnButtonMarks(this.state(), this._inputs(), {
			host: this.host(),
			type: this.type(),
			tabIndex: this.tabIndex(),
		}),
	);

	constructor() {
		const renderer = inject(Renderer2);
		const capture = { capture: true };
		const block = (event: Event): void => {
			brnApplyAction(brnButtonActivation(this._blocked()), event);
		};
		const stops = [
			renderer.listen(this._element, 'click', block, capture),
			renderer.listen(this._element, 'auxclick', block, capture),
			renderer.listen(
				this._element,
				'keydown',
				(event: KeyboardEvent) => {
					this._key(event, brnButtonKeyDown, true);
				},
				capture,
			),
			renderer.listen(
				this._element,
				'keyup',
				(event: KeyboardEvent) => {
					this._key(event, brnButtonKeyUp, true);
				},
				capture,
			),
			renderer.listen(
				this._element,
				'pointerdown',
				(event: PointerEvent) => {
					this._pointerPressed(event);
				},
				capture,
			),
		];
		inject(DestroyRef).onDestroy(() => {
			for (const stop of stops) stop();
			this._program.send({ type: 'destroyed' });
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnButton>): void {
		if (changes.pending !== undefined) this._send({ type: 'pending-changed', pending: this.pending() });
	}

	public setPending(pending: boolean): void {
		this._send({ type: 'pending-changed', pending });
	}

	public registerDisabledSource(active: () => boolean): void {
		this._send({ type: 'source-registered', source: { active, kind: 'disabled' } });
	}

	public unregisterDisabledSource(active: () => boolean): void {
		this._send({ type: 'source-unregistered', active, kinds: DISABLED_KINDS });
	}

	public registerAriaDisabledSource(active: () => boolean, kind: BrnButtonAriaDisabledSourceKind = 'announced'): void {
		this._send({ type: 'source-registered', source: { active, kind } });
	}

	public unregisterAriaDisabledSource(active: () => boolean): void {
		this._send({ type: 'source-unregistered', active, kinds: ARIA_DISABLED_KINDS });
	}

	protected _send(event: BrnButtonEvent): void {
		this._program.send(event);
	}

	protected _pointerEntered(event: PointerEvent): void {
		this._send({ type: 'pointer-entered', pointerType: brnPointerTypeOf(event) });
	}

	protected _pointerReleased(event: PointerEvent): void {
		this._send({ type: 'pointer-released', pointerType: brnPointerTypeOf(event) });
	}

	protected _focused(event: FocusEvent): void {
		this._send({ type: 'focused', visible: event.target instanceof Element && event.target.matches(':focus-visible') });
	}

	protected _keyDown(event: KeyboardEvent): void {
		this._key(event, brnButtonKeyDown, false);
	}

	protected _keyUp(event: KeyboardEvent): void {
		this._key(event, brnButtonKeyUp, false);
	}

	private _key(event: KeyboardEvent, decide: BrnButtonKeyDecision, capturing: boolean): void {
		const host = this._keyHost();
		if (host.blocked !== capturing) return;
		if (brnApplyAction(decide(host, this._keyOf(event)), event)) brnDispatchClick(this._element, event);
	}

	private _pointerPressed(event: PointerEvent): void {
		brnApplyAction(brnButtonPointerDown(this._blocked()), event);
		if (event.button === 0) this._send({ type: 'pointer-pressed' });
	}

	private _blocked(): boolean {
		return untracked(() => this.disabling().blocked);
	}

	private _keyHost(): BrnButtonKeyHost {
		return { host: untracked(() => this.host()), link: brnIsLink(this._element), blocked: this._blocked() };
	}

	private _keyOf(event: KeyboardEvent): { key: string; own: boolean; prevented: boolean } {
		return { key: event.key, own: event.target === this._element, prevented: event.defaultPrevented };
	}

	private _announce(): void {
		if (this._element.id.length === 0) this._element.id = this._ids.next(ID_PREFIX);
		this._announcer.announceName(this._element.id);
	}
}
