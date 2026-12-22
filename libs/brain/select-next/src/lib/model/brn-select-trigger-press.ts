import {
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectStep,
	brnSelectStepped,
} from './brn-select-model';

type Live<Key, Value, List, Mark, Part> = BrnSelectLive<Key, Value, List, Mark, Part>;
type Open<Key, Value, List, Mark, Part> = BrnSelectOpen<Key, Value, List, Mark, Part>;

export function brnSelectTriggerPressed<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	event: Extract<
		BrnSelectEvent<Key, Value, List, Mark, Part, Cause>,
		{ readonly type: 'trigger-pressed' | 'trigger-clicked' }
	>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (event.type) {
		case 'trigger-pressed': {
			return brnSelectStepped({ ...state, triggerPress: 'awaiting-click' }, [], true);
		}
		case 'trigger-clicked': {
			switch (state.triggerPress) {
				case 'awaiting-click': {
					return brnSelectStepped({ ...state, triggerPress: 'none' }, [], true);
				}
				case 'none': {
					return brnSelectStepped(state, [], true, 'toggle');
				}
			}
		}
	}
}

export function brnSelectTriggerReleased<Key, Value, List, Mark, Part>(
	state: Open<Key, Value, List, Mark, Part>,
): Open<Key, Value, List, Mark, Part> {
	switch (state.triggerPress) {
		case 'awaiting-click': {
			return { ...state, triggerPress: 'none' };
		}
		case 'none': {
			return state;
		}
	}
}
