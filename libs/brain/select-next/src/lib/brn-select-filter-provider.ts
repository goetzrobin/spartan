import { Directive, computed, forwardRef, input, output, untracked } from '@angular/core';
import {
	type BrnFilterFn,
	type BrnFilterMatching,
	type BrnFilterValueChangeReason,
	brnFilterMatchingOf,
} from '@spartan-ng/brain/core';
import { BRN_SELECT_FILTER } from './brn-select-filter-token';

export interface BrnSelectFilterChangeDetails {
	readonly value: string;
	readonly reason: BrnFilterValueChangeReason;
	cancel(): void;
}

@Directive({
	selector: '[brnSelectFilterProvider]',
	exportAs: 'brnSelectFilterProvider',
	providers: [{ provide: BRN_SELECT_FILTER, useExisting: forwardRef(() => BrnSelectFilterProvider) }],
})
export class BrnSelectFilterProvider {
	public readonly filter = input<BrnFilterFn | null | undefined>(undefined);
	public readonly locale = input<Intl.LocalesArgument>(undefined);
	public readonly value = input<string | undefined>(undefined);
	public readonly defaultValue = input<string>('');
	public readonly valueChange = output<string>();
	public readonly valueChangeDetails = output<BrnSelectFilterChangeDetails>();

	public readonly matching = computed<BrnFilterMatching>(() => brnFilterMatchingOf(this.filter(), this.locale()));
	public readonly controlledQuery = computed(() => this.value() ?? null);

	public initialQuery(): string {
		return untracked(this.value) ?? untracked(this.defaultValue);
	}

	public propose(value: string, reason: BrnFilterValueChangeReason, write: (value: string) => void): void {
		const decision = new AbortController();
		this.valueChangeDetails.emit({
			value,
			reason,
			cancel: () => {
				decision.abort();
			},
		});
		if (decision.signal.aborted) return;
		if (untracked(this.value) === undefined) write(value);
		this.valueChange.emit(value);
	}
}
