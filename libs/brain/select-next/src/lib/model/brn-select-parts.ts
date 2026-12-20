import {
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectParts,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';

type Live<Key, Value, List> = BrnSelectLive<Key, Value, List>;
type Registering<Key, Value, List, Cause> = Extract<
	BrnSelectEvent<Key, Value, List, Cause>,
	{
		readonly type:
			| 'value-part-added'
			| 'value-part-removed'
			| 'item-text-added'
			| 'item-text-removed'
			| 'scroll-arrow-added'
			| 'scroll-arrow-removed';
	}
>;

export function brnSelectPartsWithout<Key>(parts: BrnSelectParts<Key>, key: Key): BrnSelectParts<Key> {
	return { ...parts, texts: parts.texts.filter((slot) => slot.key !== key) };
}

export function brnSelectPartRegistered<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	event: Registering<Key, Value, List, Cause>,
): BrnSelectStep<Key, Value, List, Cause> {
	const { parts } = state;
	switch (event.type) {
		case 'value-part-added': {
			if (parts.value === event.part) return brnSelectIgnored(state);
			return brnSelectStepped({ ...state, parts: { ...parts, value: event.part } });
		}
		case 'value-part-removed': {
			if (parts.value !== event.part) return brnSelectIgnored(state);
			return brnSelectStepped({ ...state, parts: { ...parts, value: null } });
		}
		case 'item-text-added': {
			if (parts.texts.some((slot) => slot.text === event.text)) return brnSelectIgnored(state);
			const texts = [...parts.texts, { key: event.key, text: event.text }];
			return brnSelectStepped({ ...state, parts: { ...parts, texts } });
		}
		case 'item-text-removed': {
			if (!parts.texts.some((slot) => slot.text === event.text)) return brnSelectIgnored(state);
			const texts = parts.texts.filter((slot) => slot.text !== event.text);
			return brnSelectStepped({ ...state, parts: { ...parts, texts } });
		}
		case 'scroll-arrow-added': {
			return brnSelectStepped({ ...state, parts: { ...parts, scrollArrows: parts.scrollArrows + 1 } });
		}
		case 'scroll-arrow-removed': {
			if (parts.scrollArrows === 0) return brnSelectIgnored(state);
			return brnSelectStepped({ ...state, parts: { ...parts, scrollArrows: parts.scrollArrows - 1 } });
		}
	}
}
