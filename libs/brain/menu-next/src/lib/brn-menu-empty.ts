import { ChangeDetectionStrategy, Component } from '@angular/core';
import { injectBrnMenuFilter } from './brn-menu-filter-part';

/** Announces and shows its content while the query of a filterable menu matches no item. */
@Component({
	selector: '[brnMenuEmpty],brn-menu-empty',
	exportAs: 'brnMenuEmpty',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' },
	template: '@if (_filter.empty()) {<ng-content />}',
})
export class BrnMenuEmpty {
	protected readonly _filter = injectBrnMenuFilter('brnMenuEmpty');
}
