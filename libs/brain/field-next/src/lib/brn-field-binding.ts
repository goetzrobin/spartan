import {
	type AfterContentChecked,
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
import { EMPTY, Subject } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import type { BrnFieldFormsBinder } from './brn-field-binders';
import { brnFieldFormsAdapter } from './brn-field-forms';
import { BRN_FIELD_PORT_PROVIDER } from './brn-field-port';
import { BRN_FIELD_PORT } from './brn-field-reports';
import {
	BRN_FIELD_ITEM,
	BRN_FORM,
	BRN_LABELABLE,
	type BrnFieldControlHandle,
	type BrnFieldRef,
	type BrnFieldWatcher,
} from './brn-field-token';
import { type BrnFieldAbove, brnFieldBindingClaim, brnFieldOuterControl } from './model/brn-field-claim';
import { brnFieldControlView } from './model/brn-field-control-views';
import type { BrnFieldFormsBound, BrnFieldReportEvent } from './model/brn-field-model';
import { brnFieldControlNameOf, brnFieldFormsClaimable, brnFieldFormsFactsOf } from './model/brn-field-reads';
import { brnFieldDisabledFor } from './model/brn-field-scope';
import { brnLabelableDescribedBy } from './model/brn-labelable-model';

const NO_IDS: readonly string[] = [];
const FORM = 'form';
const SUBMIT = 'submit';
const RESET = 'reset';
const SOURCE_PREFIX = 'brn-field-binding';

@Directive({
	selector: '[brnFieldBinding]',
	exportAs: 'brnFieldBinding',
	providers: [BRN_FIELD_PORT_PROVIDER],
})
export class BrnFieldBinding implements AfterContentChecked, DoCheck {
	private readonly _injector = inject(Injector);
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _listening = new AbortController();
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _port = inject(BRN_FIELD_PORT, { self: true });
	private readonly _reports = this._port.reports;
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._listening.abort();
		this._reports.formsBinderLeft(this._binder);
		this._reports.formsReleased(this.source);
	});
	private readonly _item = inject(BRN_FIELD_ITEM, { optional: true });
	private readonly _form = inject(BRN_FORM, { optional: true });
	private readonly _parent = inject(BrnFieldBinding, { optional: true, skipSelf: true });
	private readonly _adapter = computed(() =>
		brnFieldFormsAdapter(
			this.ngControl(),
			this._injector.get(ControlContainer, null, { optional: true }),
			this._injector.get(ErrorStateMatcher),
		),
	);

	private readonly _bound = new Subject<BrnFieldFormsBound | null>();
	private readonly _binder: BrnFieldFormsBinder = {
		source: inject(BrnIds).next(SOURCE_PREFIX),
		bind: (bound) => {
			this._bound.next(bound);
		},
		claim: () => {
			this._claim();
		},
	};

	public readonly source = this._binder.source;
	private readonly _own = computed(() => this._injector.get(NgControl, null, { self: true, optional: true }));
	private readonly _outer = computed(() => {
		const parent = this._parent;
		const inherited = this._injector.get(NgControl, null, { skipSelf: true, optional: true });
		const reached = this._port.formsAbove();
		const above: BrnFieldAbove<NgControl> = this.inField
			? { kind: 'field', control: reached instanceof NgControl ? reached : null }
			: { kind: 'no-field' };
		if (parent === null) return brnFieldOuterControl(inherited, null, above);
		const claim = { control: parent.ngControl(), owner: parent.formsOwner(), sameField: parent.field === this.field };
		return brnFieldOuterControl(inherited, claim, above);
	});
	private readonly _claimed = computed(() => brnFieldBindingClaim(this._own(), this._outer(), this.source));
	public readonly ngControl: Signal<NgControl | null> = computed(() => this._claimed().control);
	public readonly formsOwner: Signal<string> = computed(() => this._claimed().owner);

	public readonly labelable = inject(BRN_LABELABLE, { optional: true });
	public readonly field: BrnFieldRef = this._port.field;
	public readonly inField = this._port.inField;
	public readonly forms = computed(() => brnFieldFormsFactsOf(this.field.state()));
	public readonly controlName = computed(() =>
		this.inField ? brnFieldControlNameOf(this.field.state(), this.source) : null,
	);
	public readonly formsStyle = computed(() => this._adapter()?.style ?? null);
	public readonly itemDisabled = computed(() => this._item?.disabled() ?? false);
	public readonly disabled = computed(() =>
		brnFieldDisabledFor(this.field.state(), this.field.context(), { kind: 'item', itemDisabled: this.itemDisabled() }),
	);
	public readonly control = computed(() =>
		brnFieldControlView(this.field.state(), this.field.context(), this.source, this.itemDisabled()),
	);
	public readonly labelId = computed(() => this.labelable?.labelId() ?? null);
	public readonly messageIds = computed(() => this.labelable?.messageIds() ?? NO_IDS);

	constructor() {
		this._bound
			.pipe(
				switchMap((bound) => (bound === null ? EMPTY : (untracked(this._adapter)?.events(bound) ?? EMPTY))),
				takeUntilDestroyed(this._destroyRef),
			)
			.subscribe((event) => {
				this._claim();
				if (untracked(this._adapter)?.resets(event) === true) this._reports.formsReset(this.source);
			});
		this._reports.formsBinderJoined(this._binder);
		afterNextRender(() => {
			const form = this._form === null ? this._element.closest(FORM) : null;
			form?.addEventListener(
				SUBMIT,
				() => {
					this._reports.formSubmitObserved(this.source);
				},
				{ capture: true, signal: this._listening.signal },
			);
			for (const settled of [SUBMIT, RESET]) {
				this._element.closest(FORM)?.addEventListener(
					settled,
					() => {
						afterNextRender(
							() => {
								this._claim();
							},
							{ injector: this._injector },
						);
					},
					{ signal: this._listening.signal },
				);
			}
			this._claim();
		});
	}

	ngDoCheck(): void {
		if (untracked(this._adapter)?.evented === false) this._claim();
	}

	ngAfterContentChecked(): void {
		if (untracked(this._adapter)?.evented === true) this._claim();
	}

	private _claim(): void {
		if (brnFieldFormsClaimable(untracked(this.field.state), this.source)) this._observe();
	}

	private _observe(): void {
		const adapter = untracked(this._adapter);
		if (adapter === null) return;
		const facts = adapter.observe();
		if (facts === null) this._reports.formsReleased(this.source);
		else this._reports.formsObserved(this.source, facts);
	}

	public send(event: BrnFieldReportEvent<BrnFieldControlHandle>): void {
		this.field.send(event);
	}

	public watch(watcher: BrnFieldWatcher): void {
		if (this._item === null) this.field.watchDisabled(watcher);
		else this._item.watch(watcher);
	}

	public unwatch(watcher: BrnFieldWatcher): void {
		if (this._item === null) this.field.unwatchDisabled(watcher);
		else this._item.unwatch(watcher);
	}

	public describedBy(own: string | null): string | null {
		return brnLabelableDescribedBy(own, NO_IDS, this.messageIds());
	}
}
