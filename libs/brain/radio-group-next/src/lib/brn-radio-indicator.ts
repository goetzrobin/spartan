import { computed, DestroyRef, Directive, ElementRef, inject, type OnInit } from '@angular/core';
import { type BrnRadioIndicatorRef } from './brn-radio-group-token';
import { BrnRadioPart } from './brn-radio-part';
import { BrnRadioProgram } from './brn-radio-program';
import { brnRadioEndingStyle, brnRadioStartingStyle } from './model/brn-radio-views';

@Directive({
	selector: '[brnRadioIndicator],brn-radio-indicator',
	exportAs: 'brnRadioIndicator',
	hostDirectives: [BrnRadioPart],
	host: {
		'[attr.data-starting-style]': '_startingStyle()',
		'[attr.data-ending-style]': '_endingStyle()',
	},
})
export class BrnRadioIndicator implements BrnRadioIndicatorRef, OnInit {
	private readonly _program = inject(BrnRadioProgram);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	protected readonly _startingStyle = computed(() => brnRadioStartingStyle(this._program.state()));
	protected readonly _endingStyle = computed(() => brnRadioEndingStyle(this._program.state()));

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._program.send({ type: 'indicator-detached', indicator: this });
		});
	}

	ngOnInit(): void {
		this._program.send({ type: 'indicator-attached', indicator: this });
	}
}
