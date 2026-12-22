import {
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';

type Live<Key, Value, List, Mark, Part> = BrnSelectLive<Key, Value, List, Mark, Part>;

function pressedAgain<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.triggerPress) {
		case 'awaiting-click': {
			return brnSelectStepped({ ...state, triggerPress: 'none' });
		}
		case 'none': {
			return brnSelectIgnored(state);
		}
	}
}

function clicked<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.triggerPress) {
		case 'awaiting-click': {
			return brnSelectStepped({ ...state, triggerPress: 'none' }, [], true);
		}
		case 'none': {
			return brnSelectStepped(state, [], true, 'toggle');
		}
	}
}

export function brnSelectTriggerPressed<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	event: Extract<
		BrnSelectEvent<Key, Value, List, Mark, Part, Cause>,
		{ readonly type: 'trigger-pressed' | 'next-press-began' | 'trigger-clicked' }
	>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (event.type) {
		case 'trigger-pressed': {
			return brnSelectStepped({ ...state, triggerPress: 'awaiting-click' }, [{ type: 'await-next-press' }], true);
		}
		case 'next-press-began': {
			return pressedAgain(state);
		}
		case 'trigger-clicked': {
			return clicked(state);
		}
	}
}
