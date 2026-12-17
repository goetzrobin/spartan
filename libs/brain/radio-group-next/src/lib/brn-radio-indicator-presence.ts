import {
	booleanAttribute,
	ChangeDetectorRef,
	DestroyRef,
	Directive,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	TemplateRef,
	ViewContainerRef,
} from '@angular/core';
import type { BrnRadioPresenceRef } from './brn-radio-group-token';
import { BrnRadioProgram } from './brn-radio-program';

@Directive({
	selector: 'ng-template[brnRadioIndicatorPresence]',
	exportAs: 'brnRadioIndicatorPresence',
})
export class BrnRadioIndicatorPresence implements BrnRadioPresenceRef, OnChanges, OnInit {
	private readonly _program = inject(BrnRadioProgram);
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _changes = inject(ChangeDetectorRef);

	public readonly keepMounted = input<boolean, unknown>(false, {
		alias: 'brnRadioIndicatorPresenceKeepMounted',
		transform: booleanAttribute,
	});

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._program.send({ type: 'presence-detached', presence: this });
		});
	}

	ngOnInit(): void {
		this._program.send({ type: 'presence-attached', presence: this, keepMounted: this.keepMounted() });
	}

	ngOnChanges(changes: SimpleChanges<BrnRadioIndicatorPresence>): void {
		if (changes.keepMounted === undefined || changes.keepMounted.firstChange) return;
		this._program.send({ type: 'keep-mounted-input-changed', presence: this, keepMounted: this.keepMounted() });
	}

	public mount(): void {
		this._viewContainer.createEmbeddedView(this._template);
		this._changes.markForCheck();
	}

	public unmount(): void {
		this._viewContainer.clear();
	}
}
