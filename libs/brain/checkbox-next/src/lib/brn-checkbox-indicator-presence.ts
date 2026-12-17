import {
	booleanAttribute,
	Directive,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	TemplateRef,
	untracked,
	ViewContainerRef,
} from '@angular/core';
import { brnCheckboxIndicatorProgram } from './brn-checkbox-indicator-program';
import {
	BRN_CHECKBOX_INDICATOR_PRESENCE,
	type BrnCheckboxIndicatorPresenceRef,
	injectBrnCheckbox,
} from './brn-checkbox-token';

@Directive({
	selector: 'ng-template[brnCheckboxIndicatorPresence]',
	exportAs: 'brnCheckboxIndicatorPresence',
	providers: [
		{ provide: BRN_CHECKBOX_INDICATOR_PRESENCE, useExisting: forwardRef(() => BrnCheckboxIndicatorPresence) },
	],
})
export class BrnCheckboxIndicatorPresence implements BrnCheckboxIndicatorPresenceRef, OnChanges, OnInit {
	private readonly _checkbox = injectBrnCheckbox('BrnCheckboxIndicatorPresence');
	private readonly _program = brnCheckboxIndicatorProgram(
		'BrnCheckboxIndicatorPresence',
		{ template: inject<TemplateRef<unknown>>(TemplateRef), container: inject(ViewContainerRef) },
		null,
	);

	public readonly keepMounted = input<boolean, unknown>(false, {
		alias: 'brnCheckboxIndicatorPresenceKeepMounted',
		transform: booleanAttribute,
	});

	public readonly state = this._program.state;

	ngOnInit(): void {
		this._program.send({
			type: 'attached',
			shown: untracked(() => this._checkbox.shown()),
			keepMounted: this.keepMounted(),
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnCheckboxIndicatorPresence>): void {
		if (changes.keepMounted === undefined || changes.keepMounted.firstChange) return;
		this._program.send({ type: 'keep-mounted-input-changed', keepMounted: this.keepMounted() });
	}
}
