import { FocusMonitor } from '@angular/cdk/a11y';
import type { BooleanInput } from '@angular/cdk/coercion';
import { isPlatformBrowser } from '@angular/common';
import {
	type AfterContentInit,
	afterRenderEffect,
	booleanAttribute,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	computed,
	DestroyRef,
	DOCUMENT,
	ElementRef,
	forwardRef,
	inject,
	input,
	linkedSignal,
	model,
	type OnDestroy,
	output,
	PLATFORM_ID,
	Renderer2,
	signal,
	viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { BrnFieldControl, BrnFieldControlDescribedBy, provideBrnLabelable } from '@spartan-ng/brain/field';
import { type ChangeFn, type TouchFn } from '@spartan-ng/brain/forms';

export const BRN_CHECKBOX_VALUE_ACCESSOR = {
	provide: NG_VALUE_ACCESSOR,
	useExisting: forwardRef(() => BrnCheckbox),
	multi: true,
};

let uniqueIdCounter = 0;

const CONTAINER_POST_FIX = '-checkbox';

@Component({
	selector: 'brn-checkbox',
	exportAs: 'brnCheckbox',
	imports: [BrnFieldControlDescribedBy],
	providers: [BRN_CHECKBOX_VALUE_ACCESSOR, provideBrnLabelable(BrnCheckbox)],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnFieldControl],
	host: {
		'[style]': 'hostStyles()',
		'[attr.id]': '_state().id',
		'[attr.name]': '_state().name',
		'[attr.aria-labelledby]': 'null',
		'[attr.aria-label]': 'null',
		'[attr.aria-describedby]': 'null',
		'[attr.data-invalid]': '_invalid?.() ? "true" : null',
		'[attr.data-matches-spartan-invalid]': 'spartanInvalid?.() ? "true" : null',
		'[attr.data-touched]': '_controlTouched?.() ? "true" : null',
		'[attr.data-dirty]': '_dirty?.() ? "true" : null',
		'[attr.data-state]': '_dataState()',
		'[attr.data-focus-visible]': '_focusVisible()',
		'[attr.data-focus]': '_focused()',
		'[attr.data-disabled]': '_state().disabled()',
	},
	template: `
		<button
			#checkBox
			brnFieldControlDescribedBy
			role="checkbox"
			type="button"
			[attr.id]="_buttonId()"
			[attr.name]="_buttonName()"
			[class]="class()"
			[attr.aria-checked]="_ariaChecked()"
			[attr.aria-required]="required() ? 'true' : null"
			[attr.aria-invalid]="spartanInvalid() ? 'true' : null"
			[attr.aria-label]="ariaLabel() || null"
			[attr.aria-labelledby]="mutableAriaLabelledby() || null"
			[aria-describedby]="ariaDescribedby()"
			[attr.data-state]="_dataState()"
			[attr.data-focus-visible]="_focusVisible()"
			[attr.data-focus]="_focused()"
			[attr.data-disabled]="_state().disabled()"
			[disabled]="_state().disabled()"
			[tabIndex]="_state().disabled() ? -1 : 0"
			(click)="$event.preventDefault(); toggle()"
		>
			<ng-content />
		</button>
	`,
})
export class BrnCheckbox implements ControlValueAccessor, AfterContentInit, OnDestroy {
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _renderer = inject(Renderer2);
	private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly _focusMonitor = inject(FocusMonitor);
	private readonly _cdr = inject(ChangeDetectorRef);
	private readonly _fieldControl = inject(BrnFieldControl, { optional: true });
	private readonly _document = inject(DOCUMENT);
	private readonly _isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

	protected readonly _focusVisible = signal(false);
	protected readonly _focused = signal(false);

	/**
	 * The checked state of the checkbox.
	 * Can be bound with [(checked)] for two-way binding.
	 */
	public readonly checkedInput = input<boolean, BooleanInput>(false, { alias: 'checked', transform: booleanAttribute });
	public readonly checked = linkedSignal(this.checkedInput);

	/** Emits when checked state changes. */
	public readonly checkedChange = output<boolean>();

	/**
	 * Read-only signal of current checkbox state.
	 * Use this when you only need to read state without changing it.
	 */
	public readonly isChecked = this.checked.asReadonly();

	/*
	 * The indeterminate state of the checkbox.
	 * For example, a "select all/deselect all" checkbox may be in the indeterminate state when some but not all of its sub-controls are checked.
	 */
	public readonly indeterminate = model<boolean>(false);

	/**
	 * Computed data-state attribute value based on checked state.
	 * Returns 'checked', 'unchecked', or 'indeterminate'.
	 */
	protected readonly _dataState = computed(() => {
		if (this.indeterminate()) return 'indeterminate';
		return this.checked() ? 'checked' : 'unchecked';
	});

	/**
	 * Computed aria-checked attribute value for accessibility.
	 * Returns 'true', 'false', or 'mixed' (for indeterminate).
	 */
	protected readonly _ariaChecked = computed(() => {
		if (this.indeterminate()) return 'mixed';
		return this.checked() ? 'true' : 'false';
	});

	/**
	 * Unique identifier for checkbox component.
	 * When provided, inner button gets ID without '-checkbox' suffix.
	 * Auto-generates ID when omitted or `null`, so wrappers can forward an optional id.
	 */
	public readonly id = input<string | null>(null);
	private readonly _autoId = `brn-checkbox-${++uniqueIdCounter}`;

	/**
	 * Form control name for checkbox.
	 * When provided, inner button gets name without '-checkbox' suffix.
	 */
	public readonly name = input<string | null>(null);

	/**
	 * CSS classes applied to inner button element.
	 */
	public readonly class = input<string | null>(null);

	/**
	 * Styles applied to the host element. Bound via `[style]` so they apply through the CSSOM and are
	 * not blocked by a strict Content-Security-Policy.
	 */
	public readonly hostStyles = input<string>('display: contents');

	/**
	 * Accessibility label for screen readers.
	 * Use when no visible label exists.
	 */
	public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

	/**
	 * ID of element that labels this checkbox for accessibility.
	 * Auto-set when checkbox is inside label element.
	 */
	public readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
	public readonly mutableAriaLabelledby = linkedSignal(() => this.ariaLabelledby());

	/**
	 * ID of element that describes this checkbox for accessibility.
	 */
	public readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });

	/**
	 * Whether checkbox is required in a form.
	 */
	public readonly requiredInput = input<boolean, BooleanInput>(false, {
		alias: 'required',
		transform: booleanAttribute,
	});
	private readonly _hostRequired = this._elementRef.nativeElement.hasAttribute('required');
	public readonly required = computed(() => this._hostRequired || this.requiredInput());

	/**
	 * Whether checkbox is disabled.
	 * Disabled checkboxes cannot be toggled and indicate disabled state through data-disabled attribute.
	 */
	public readonly disabled = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

	/**
	 * Whether to force the field into an invalid state, regardless of the form control's state.
	 * Overrides both the `data-invalid` and `data-matches-spartan-invalid` attributes.
	 */
	public readonly forceInvalid = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

	/**
	 * Computed state for checkbox container and accessibility.
	 * Manages ID, name, and disabled state.
	 */
	protected readonly _state = computed(() => {
		const name = this.name();
		const id = this.id() ?? this._autoId;
		return {
			disabled: signal(this.disabled()),
			name: name ? name + CONTAINER_POST_FIX : null,
			id: id ? id + CONTAINER_POST_FIX : null,
		};
	});

	protected readonly _buttonId = computed(() => this._getCheckboxButtonId(this._state().id));

	protected readonly _buttonName = computed(() => this._getCheckboxButtonId(this._state().name));

	public readonly labelableId = this._buttonId;

	protected readonly _dirty = this._fieldControl?.dirty;
	protected readonly _invalid = computed(() => this.forceInvalid() || (this._fieldControl?.invalid?.() ?? null));
	public readonly spartanInvalid = computed(
		() => this.forceInvalid() || (this._fieldControl?.spartanInvalid?.() ?? null),
	);
	protected readonly _controlTouched = this._fieldControl?.touched;

	/**
	 * Reference to the checkbox button element in the template.
	 */
	public readonly checkbox = viewChild.required<ElementRef<HTMLButtonElement>>('checkBox');

	/**
	 * Event emitted when checkbox is blurred (loses focus).
	 * Used for form validation.
	 */
	public readonly touched = output();

	constructor() {
		afterRenderEffect(() => {
			const state = this._state();
			const isDisabled = state.disabled();

			if (!this._elementRef.nativeElement || !this._isBrowser) return;

			const newLabelId = state.id + '-label';
			const checkboxButtonId = this._getCheckboxButtonId(state.id);
			const labelElement =
				this._elementRef.nativeElement.closest('label') ??
				this._document.querySelector(`label[for="${checkboxButtonId}"]`);

			if (!labelElement) return;
			const existingLabelId = labelElement.id;

			this._renderer.setAttribute(labelElement, 'data-disabled', isDisabled ? 'true' : 'false');
			this.mutableAriaLabelledby.set(existingLabelId || newLabelId);

			if (!existingLabelId || existingLabelId.length === 0) {
				this._renderer.setAttribute(labelElement, 'id', newLabelId);
			}
		});
	}

	// eslint-disable-next-line @typescript-eslint/no-empty-function
	protected _onChange: ChangeFn<boolean> = () => {};
	// eslint-disable-next-line @typescript-eslint/no-empty-function
	private _onTouched: TouchFn = () => {};

	/**
	 * Toggles checkbox between checked/unchecked states.
	 * If checkbox is indeterminate, sets to checked.
	 * Does nothing if checkbox is disabled.
	 */
	toggle() {
		if (this._state().disabled()) return;

		this._onTouched();
		this.touched.emit();

		const newChecked = this.indeterminate() ? true : !this.checked();
		this.indeterminate.set(false);
		this.checkedChange.emit(newChecked);
		this.checked.set(newChecked);
		this._onChange(newChecked);
	}

	ngAfterContentInit() {
		this._focusMonitor
			.monitor(this._elementRef, true)
			.pipe(takeUntilDestroyed(this._destroyRef))
			.subscribe((focusOrigin) => {
				if (focusOrigin) this._focused.set(true);
				if (focusOrigin === 'keyboard' || focusOrigin === 'program') {
					this._focusVisible.set(true);
					this._cdr.markForCheck();
				}
				if (!focusOrigin) {
					// A focused element can blur synchronously while Angular is rendering when it becomes disabled,
					// so defer form-state writes until the next microtask. See angular/angular#17793.
					// The checkbox may be destroyed before that microtask runs. See spartan-ng/spartan#1630.
					queueMicrotask(() => {
						this._handleBlur();
					});
				}
			});
	}

	private _handleBlur(): void {
		if (this._destroyRef.destroyed) return;

		this._focusVisible.set(false);
		this._focused.set(false);
		this._onTouched();
		this.touched.emit();
		this._cdr.markForCheck();
	}

	ngOnDestroy() {
		this._focusMonitor.stopMonitoring(this._elementRef);
	}

	/**
	 * Gets proper ID for inner button element.
	 * Removes '-checkbox' suffix if present in container ID.
	 *
	 * @param idPassedToContainer - ID applied to container element
	 * @returns ID to use for inner button or null
	 */
	protected _getCheckboxButtonId(idPassedToContainer: string | null | undefined): string | null {
		return idPassedToContainer ? idPassedToContainer.replace(new RegExp(CONTAINER_POST_FIX + '$'), '') : null;
	}

	/**
	 * Updates internal state when control value changes from outside.
	 * Handles boolean and 'indeterminate' values.
	 * Part of ControlValueAccessor interface.
	 *
	 * @param value - New checkbox state (true/false/'indeterminate')
	 */
	writeValue(value: boolean): void {
		this.checked.set(value);
	}

	/**
	 * Registers callback for value changes.
	 * Part of ControlValueAccessor interface.
	 *
	 * @param fn - Function to call when value changes
	 */
	registerOnChange(fn: ChangeFn<boolean>): void {
		this._onChange = fn;
	}

	/**
	 * Registers callback for touched events.
	 * Part of ControlValueAccessor interface.
	 *
	 * @param fn - Function to call when control is touched
	 */
	registerOnTouched(fn: TouchFn): void {
		this._onTouched = fn;
	}

	/**
	 * Updates disabled state from form control.
	 * Part of ControlValueAccessor interface.
	 *
	 * @param isDisabled - Whether checkbox should be disabled
	 */
	setDisabledState(isDisabled: boolean): void {
		this._state().disabled.set(isDisabled);
		this._cdr.markForCheck();
	}
}
