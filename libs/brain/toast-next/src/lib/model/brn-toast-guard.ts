import { brnToastShownIds } from './brn-toast-derived';
import type { BrnToastGuardSource, BrnToastLiveState, BrnToastStep } from './brn-toast-model';

export function brnToastGuardEntered<Data>(
	state: BrnToastLiveState<Data>,
	from: BrnToastGuardSource,
	limit: number,
): BrnToastStep<Data> {
	const first = from === 'viewport' ? (brnToastShownIds(state.toasts, limit)[0] ?? null) : null;
	return { state, commands: [first === null ? { type: 'restore-origin' } : { type: 'focus-toast', id: first }] };
}
