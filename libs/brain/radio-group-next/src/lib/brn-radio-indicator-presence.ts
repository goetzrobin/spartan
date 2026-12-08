import {
	ChangeDetectorRef,
	DestroyRef,
	Directive,
	inject,
	type OnInit,
	TemplateRef,
	ViewContainerRef,
} from '@angular/core';
import type { BrnRadioPresenceRef } from './brn-radio-group-token';
import { BrnRadioProgram } from './brn-radio-program';

@Directive({
	selector: 'ng-template[brnRadioIndicatorPresence]',
	exportAs: 'brnRadioIndicatorPresence',
})
export class BrnRadioIndicatorPresence implements BrnRadioPresenceRef, OnInit {
	private readonly _program = inject(BrnRadioProgram);
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _changes = inject(ChangeDetectorRef);

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._program.send({ type: 'presence-detached', presence: this });
		});
	}

	ngOnInit(): void {
		this._program.send({ type: 'presence-attached', presence: this });
	}

	public mount(): void {
		if (this._viewContainer.length > 0) return;
		this._viewContainer.createEmbeddedView(this._template);
		this._changes.markForCheck();
	}

	public unmount(): void {
		this._viewContainer.clear();
	}
}
