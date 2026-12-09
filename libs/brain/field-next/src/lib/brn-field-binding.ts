import {
	afterNextRender,
	computed,
	DestroyRef,
	Directive,
	type DoCheck,
	ElementRef,
	inject,
	Injector,
	type Signal,
	untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlContainer, NgControl } from '@angular/forms';
import { BrnIds } from '@spartan-ng/brain/core';
import { ErrorStateMatcher } from '@spartan-ng/brain/forms';
import { brnFieldCell } from './brn-field-cell';
import { brnFieldFormsAdapter } from './brn-field-forms';
import {
	BRN_FIELD,
	BRN_FIELD_ITEM,
	BRN_LABELABLE,
	type BrnFieldProgramEvent,
	type BrnFieldRef,
} from './brn-field-token';
import { brnFieldClaimedControl, brnFieldOuterControl } from './model/brn-field-claim';
import { brnFieldControlView } from './model/brn-field-control-views';
import { brnFieldFormsFactsOf } from './model/brn-field-reads';
import { brnLabelableDescribedBy } from './model/brn-labelable-model';

const NO_IDS: readonly string[] = [];
const FORM = 'form';
const SUBMIT = 'submit';
const SOURCE_PREFIX = 'brn-field-binding';

@Directive({
	selector: '[brnFieldBinding]',
	exportAs: 'brnFieldBinding',
})
export class BrnFieldBinding implements DoCheck {
	private readonly _injector = inject(Injector);
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _listening = new AbortController();
	private readonly _destroyRef = inject(DestroyRef);
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._listening.abort();
		this.field.send({ type: 'forms-released', source: this.source });
	});
	private readonly _root = inject(BRN_FIELD, { optional: true });
	private readonly _item = inject(BRN_FIELD_ITEM, { optional: true });
	private readonly _parent = inject(BrnFieldBinding, { optional: true, skipSelf: true });
	private readonly _adapter = computed(() =>
		brnFieldFormsAdapter(
			this.ngControl(),
			this._injector.get(ControlContainer, null, { optional: true }),
			this._injector.get(ErrorStateMatcher),
		),
	);

	public readonly source = inject(BrnIds).next(SOURCE_PREFIX);
	public readonly ngControl: Signal<NgControl | null> = computed((): NgControl | null => {
		const own = this._injector.get(NgControl, null, { self: true, optional: true });
		const inherited = this._injector.get(NgControl, null, { skipSelf: true, optional: true });
		return brnFieldClaimedControl(own, brnFieldOuterControl(inherited, this._parent?.ngControl() ?? null));
	});

	public readonly labelable = inject(BRN_LABELABLE, { optional: true });
	public readonly field: BrnFieldRef =
		this._root ?? brnFieldCell({ native: 'ignored', mode: 'onBlur', validate: () => null }).ref;
	public readonly inField = this._root !== null;
	public readonly forms = computed(() => brnFieldFormsFactsOf(this.field.state()));
	public readonly formsStyle = computed(() => this._adapter()?.style ?? null);
	public readonly itemDisabled = computed(() => this._item?.disabled() ?? false);
	public readonly disabled = computed(() => this.field.disabled() || this.itemDisabled());
	public readonly control = computed(() =>
		brnFieldControlView(this.field.state(), this.field.context(), this.source, this.itemDisabled()),
	);
	public readonly invalid = computed(() => this.field.facts().valid === false && !this.field.disabled());
	public readonly labelId = computed(() => this.labelable?.labelId() ?? null);
	public readonly messageIds = computed(() => this.labelable?.messageIds() ?? NO_IDS);

	constructor() {
		afterNextRender(() => {
			this._element.closest(FORM)?.addEventListener(
				SUBMIT,
				() => {
					if (untracked(this._adapter)?.style !== 'signal') return;
					this.field.send({ type: 'form-submitted', value: untracked(this.ngControl)?.value ?? null });
				},
				{ capture: true, signal: this._listening.signal },
			);
			const control = untracked(this.ngControl);
			for (const changes of [control?.valueChanges, control?.statusChanges]) {
				changes?.pipe(takeUntilDestroyed(this._destroyRef)).subscribe(() => {
					this._observe();
				});
			}
		});
	}

	ngDoCheck(): void {
		this._observe();
	}

	private _observe(): void {
		const adapter = untracked(this._adapter);
		if (adapter === null) return;
		const facts = adapter.observe();
		if (facts === null) this.field.send({ type: 'forms-released', source: this.source });
		else this.field.send({ type: 'forms-observed', source: this.source, facts });
	}

	public send(event: BrnFieldProgramEvent): void {
		this.field.send(event);
	}

	public describedBy(own: string | null): string | null {
		return brnLabelableDescribedBy(own, NO_IDS, this.messageIds());
	}
}
