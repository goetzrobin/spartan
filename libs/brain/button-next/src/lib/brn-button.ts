import {
	type AfterViewChecked,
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
import { brnActiveSources } from './brn-button-sources';
import {
	brnButtonBlocked,
	brnButtonContext,
	brnButtonHasHref,
	brnButtonPending,
	brnButtonSources,
} from './model/brn-button-context';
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
	type BrnButtonContext,
	type BrnButtonDecision,
	type BrnButtonEvent,
	type BrnButtonSourceKind,
	type BrnButtonState,
} from './model/brn-button-model';
import { nextBrnButtonState } from './model/brn-button-update';
import { brnButtonHost, brnButtonMarks, brnButtonNativeByDefault, type BrnButtonType } from './model/brn-button-views';

const ID_PREFIX = 'brn-button-';
const ARIA_DISABLED_KINDS: readonly BrnButtonSourceKind[] = ['announced', 'announced-and-styled'];
const DISABLED_KINDS: readonly BrnButtonSourceKind[] = ['disabled'];
const MAIN_POINTER_BUTTON = 0;
const INVALID_TAB_INDEX = 0;

function tabIndexAttribute(value: unknown): number | null {
	return value === null || value === undefined || value === '' ? null : numberAttribute(value, INVALID_TAB_INDEX);
}

@Directive({
	selector: '[brnButton]',
	exportAs: 'brnButton',
	host: {
		'[id]': 'buttonId()',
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
export class BrnButton implements OnChanges, AfterViewChecked {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _tagName = inject(HOST_TAG_NAME);
	private readonly _initialId = this._element.id || null;
	private readonly _generatedId = inject(BrnIds).next(ID_PREFIX);
	private readonly _announcer = inject(BrnButtonAnnouncer);
	private readonly _program = brnProgram<BrnButtonState, BrnButtonEvent, BrnButtonCommand, BrnButtonDecision>({
		initial: { ...BRN_BUTTON_INITIAL_STATE, href: brnIsLink(this._element) },
		update: (state, event) => nextBrnButtonState(state, event, untracked(this._context)),
		run: () => {
			this._announcer.announceName(untracked(this.buttonId));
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
	public readonly id = input<string | null>(null);

	public readonly state = this._program.state;
	public readonly buttonId = computed(() => this.id() ?? this._initialId ?? this._generatedId);
	public readonly host = computed(() =>
		brnButtonHost(this._tagName, this.nativeButton(), brnButtonHasHref(this.state())),
	);
	public readonly isPending = computed(() => brnButtonPending(this.state()));
	public readonly availability = computed(() => this._context().availability);
	private readonly _context: Signal<BrnButtonContext> = computed(() =>
		brnButtonContext(this.disabled(), this.focusableWhenDisabled(), brnActiveSources(brnButtonSources(this.state()))),
	);
	protected readonly _marks = computed(() =>
		brnButtonMarks(this.state(), this._context(), {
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

	ngAfterViewChecked(): void {
		this._send({ type: 'href-changed', href: brnIsLink(this._element) });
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
		if (event.button === MAIN_POINTER_BUTTON) this._send({ type: 'pointer-pressed' });
	}

	private _blocked(): boolean {
		return brnButtonBlocked(untracked(this.availability), untracked(this.isPending));
	}

	private _keyHost(): BrnButtonKeyHost {
		return { host: untracked(this.host), blocked: this._blocked() };
	}

	private _keyOf(event: KeyboardEvent): { key: string; own: boolean; prevented: boolean } {
		return { key: event.key, own: event.target === this._element, prevented: event.defaultPrevented };
	}
}
