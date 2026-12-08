import { computed, Directive, ElementRef, inject, type OnInit, untracked } from '@angular/core';
import { brnCheckboxIndicatorProgram } from './brn-checkbox-indicator-program';
import { BrnCheckboxPart } from './brn-checkbox-part';
import { BRN_CHECKBOX_INDICATOR_PRESENCE, injectBrnCheckbox } from './brn-checkbox-token';
import { brnCheckboxIndicatorEnding, brnCheckboxIndicatorStarting } from './model/brn-checkbox-indicator-steps';

@Directive({
	selector: '[brnCheckboxIndicator],brn-checkbox-indicator',
	exportAs: 'brnCheckboxIndicator',
	hostDirectives: [BrnCheckboxPart],
	host: {
		'[attr.data-starting-style]': '_starting() ? "" : null',
		'[attr.data-ending-style]': '_ending() ? "" : null',
	},
})
export class BrnCheckboxIndicator implements OnInit {
	private readonly _checkbox = injectBrnCheckbox('BrnCheckboxIndicator');
	private readonly _presence = inject(BRN_CHECKBOX_INDICATOR_PRESENCE, { optional: true });
	private readonly _own =
		this._presence === null
			? brnCheckboxIndicatorProgram(
					'BrnCheckboxIndicator',
					null,
					inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
				)
			: null;
	private readonly _state = this._presence?.state ?? this._own?.state;

	protected readonly _starting = computed(() => {
		const state = this._state?.();
		return state !== undefined && brnCheckboxIndicatorStarting(state);
	});
	protected readonly _ending = computed(() => {
		const state = this._state?.();
		return state !== undefined && brnCheckboxIndicatorEnding(state);
	});

	ngOnInit(): void {
		this._own?.send({ type: 'attached', shown: untracked(() => this._checkbox.shown()), keepMounted: true });
	}
}
