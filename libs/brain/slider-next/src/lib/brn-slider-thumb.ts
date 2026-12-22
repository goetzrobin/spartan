import {
	afterNextRender,
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	ElementRef,
	inject,
	input,
	NgZone,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	untracked,
	viewChild,
} from '@angular/core';
import { BrnIds, brnOptional, brnPx, type BrnUnset } from '@spartan-ng/brain/core';
import { brnSliderSomeDisabled } from './brn-slider-dom';
import { brnSliderInputStyle, brnSliderThumbPosition } from './brn-slider-thumb-dom';
import { injectBrnSlider } from './brn-slider-token';
import { brnSliderDefaultValueText, brnSliderMark, brnSliderThumbStyle } from './model/brn-slider-views';

export type BrnSliderThumbLabelFn = (index: number) => string;
export type BrnSliderThumbValueTextFn = (formattedValue: string, value: number, index: number) => string;

const NO_INDEX = -1;

@Component({
	selector: '[brnSliderThumb],brn-slider-thumb',
	exportAs: 'brnSliderThumb',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'data-brn-slider-thumb': '',
		'[attr.id]': 'thumbId()',
		'[attr.data-index]': 'index()',
		'[style]': '_style()',
		'[attr.data-orientation]': '_slider.marks().orientation',
		'[attr.data-disabled]': '_disabledMark()',
		'[attr.data-dragging]': '_slider.marks().dragging',
		'[attr.data-touched]': '_slider.marks().touched',
		'[attr.data-dirty]': '_slider.marks().dirty',
		'[attr.data-filled]': '_slider.marks().filled',
		'[attr.data-focused]': '_slider.marks().focused',
		'[attr.data-valid]': '_slider.marks().valid',
		'[attr.data-invalid]': '_slider.marks().invalid',
	},
	template: `
		<ng-content />
		<input
			#input
			type="range"
			[id]="inputId()"
			[attr.name]="_slider.name()"
			[attr.form]="_slider.form() ?? null"
			[attr.min]="_slider.settings.min()"
			[attr.max]="_slider.settings.max()"
			[attr.step]="_slider.settings.step()"
			[attr.aria-label]="_ariaLabel()"
			[attr.aria-labelledby]="_ariaLabelledby()"
			[attr.aria-describedby]="ariaDescribedby() ?? null"
			[attr.aria-orientation]="_slider.marks().orientation"
			[attr.aria-valuenow]="value()"
			[attr.aria-valuetext]="_ariaValueText()"
			[attr.aria-invalid]="_slider.invalid() ? 'true' : null"
			[attr.tabindex]="tabIndex() ?? null"
			[disabled]="disabled()"
			[required]="_slider.required()"
			[value]="value() ?? ''"
			[style]="_inputStyle()"
			(input)="_changed($event)"
			(focus)="_focused()"
			(blur)="_blurred()"
		/>
	`,
})
export class BrnSliderThumb implements OnInit, OnChanges {
	protected readonly _slider = injectBrnSlider('BrnSliderThumb');
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _zone = inject(NgZone);
	private readonly _generatedId = inject(BrnIds).next('brn-slider-thumb-');

	public readonly id = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly getAriaLabel = input<BrnSliderThumbLabelFn | undefined, BrnUnset<BrnSliderThumbLabelFn>>(undefined, {
		transform: brnOptional,
	});
	public readonly getAriaValueText = input<BrnSliderThumbValueTextFn | undefined, BrnUnset<BrnSliderThumbValueTextFn>>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly ariaLabel = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-label',
		transform: brnOptional,
	});
	public readonly ariaLabelledby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});
	public readonly ariaDescribedby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});
	public readonly ariaValuetext = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-valuetext',
		transform: brnOptional,
	});
	public readonly tabIndex = input<number | undefined, unknown>(undefined, {
		transform: (raw: unknown) => (raw === null || raw === undefined || raw === '' ? undefined : Number(raw)),
	});

	public readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
	public readonly thumbId = computed(() => this.id() ?? this._generatedId);
	public readonly index = computed(() => {
		const state = this._slider.state();
		const index = state.kind === 'live' ? state.thumbs.findIndex((thumb) => thumb.id === this.thumbId()) : NO_INDEX;
		return this._slider.values().length > 1 || index === NO_INDEX ? index : 0;
	});
	public readonly value = computed(() => this._slider.values()[this.index()] ?? null);
	public readonly disabled = computed(() => this.disabledInput() || this._slider.disabled());
	public readonly inputId = computed(() => this._slider.inputIds()[this.index()] ?? `${this.thumbId()}-input`);

	protected readonly _disabledMark = computed(() => brnSliderMark(this.disabled()));
	protected readonly _style = computed(() => {
		const state = this._slider.state();
		const active = state.kind === 'live' && !this._slider.disabled() ? state.active : null;
		const lastUsed = state.kind === 'live' ? state.lastUsed : null;
		return brnSliderThumbStyle(this._slider.layout(), this.index(), active, lastUsed);
	});
	protected readonly _inputStyle = computed(() =>
		brnSliderInputStyle(this._slider.marks().orientation, this._slider.direction()),
	);
	protected readonly _ariaLabel = computed(() => this.getAriaLabel()?.(this.index()) ?? this.ariaLabel() ?? null);
	protected readonly _ariaLabelledby = computed(
		() => this.ariaLabelledby() ?? (this._ariaLabel() === null ? this._slider.labelledBy() : null),
	);
	protected readonly _observed = afterNextRender(() => {
		this._observe();
		this._listen();
	});
	protected readonly _ariaValueText = computed(() => {
		const value = this.value();
		if (value === null) return null;
		const formatted = this._slider.format(value);
		const custom = this.getAriaValueText();
		if (custom !== undefined) return custom(formatted, value, this.index());
		return (
			this.ariaValuetext() ??
			brnSliderDefaultValueText(this._slider.values(), this.index(), formatted, this._slider.formatGiven())
		);
	});

	ngOnInit(): void {
		const id = this.thumbId();
		this._slider.send({
			type: 'thumb-registered',
			id,
			position: brnSliderThumbPosition(this._slider.element, this._element),
		});
		this._destroyRef.onDestroy(() => this._slider.send({ type: 'thumb-unregistered', id }));
	}

	ngOnChanges(changes: SimpleChanges<BrnSliderThumb>): void {
		if (changes.disabledInput === undefined || changes.disabledInput.firstChange) return;
		this._slider.send({ type: 'thumb-disabled-changed', index: untracked(this.index), disabled: this.disabledInput() });
	}

	private _keyPressed(event: KeyboardEvent): void {
		if (event.target !== untracked(this.input).nativeElement) return;
		this._slider.send({
			type: 'thumb-key-pressed',
			cause: event,
			index: untracked(this.index),
			key: event.key,
			shift: event.shiftKey,
			prevented: event.defaultPrevented,
			focusVisible: event.target instanceof Element && event.target.matches(':focus-visible'),
			someDisabled: brnSliderSomeDisabled(this._slider.thumbElements()),
		});
	}

	protected _changed(event: Event): void {
		const target = event.target;
		if (!(target instanceof HTMLInputElement)) return;
		this._slider.send({
			type: 'thumb-input-changed',
			cause: event,
			index: untracked(this.index),
			value: target.valueAsNumber,
			someDisabled: brnSliderSomeDisabled(this._slider.thumbElements()),
		});
	}

	protected _focused(): void {
		this._slider.send({ type: 'thumb-focused', index: untracked(this.index) });
	}

	protected _blurred(): void {
		this._slider.send({ type: 'thumb-blurred', index: untracked(this.index) });
	}

	private _listen(): void {
		const pressed = (event: KeyboardEvent) => {
			this._zone.run(() => {
				this._keyPressed(event);
			});
		};
		this._element.addEventListener('keydown', pressed);
		this._destroyRef.onDestroy(() => {
			this._element.removeEventListener('keydown', pressed);
		});
	}

	private _observe(): void {
		const view = this._element.ownerDocument.defaultView;
		if (view === null || typeof view.ResizeObserver !== 'function') return;
		const measure = () => {
			const rect = this._element.getBoundingClientRect();
			this._slider.send({
				type: 'thumb-resized',
				id: untracked(this.thumbId),
				size: { width: brnPx(rect.width), height: brnPx(rect.height) },
			});
		};
		const observer = new view.ResizeObserver(() => {
			measure();
			this._slider.render();
		});
		observer.observe(this._element);
		measure();
		this._destroyRef.onDestroy(() => {
			observer.disconnect();
		});
	}
}
