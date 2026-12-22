import type { BrnOrientation } from '@spartan-ng/brain/core';
import type { BrnFormControl } from '@spartan-ng/brain/form-control-next';
import type { BrnSliderMarks } from './brn-slider-token';
import type { BrnSliderState } from './model/brn-slider-model';
import type { BrnSliderNumericValue } from './model/brn-slider-numbers';
import { brnSliderDragging, brnSliderMarksOf } from './model/brn-slider-views';

export function brnSliderRootMarks(
	control: BrnFormControl<BrnSliderNumericValue | null>,
	state: BrnSliderState,
	orientation: BrnOrientation,
): BrnSliderMarks {
	return brnSliderMarksOf({
		orientation,
		disabled: control.disabled(),
		dragging: state.kind === 'live' && brnSliderDragging(state.gesture),
		touched: control.touched(),
		dirty: control.dirty(),
		filled: control.filled(control.value()),
		focused: control.focused(),
		valid: control.valid() === true,
		invalid: control.invalid(),
	});
}
