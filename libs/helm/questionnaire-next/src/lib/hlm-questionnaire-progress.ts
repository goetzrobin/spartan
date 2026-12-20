import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnQuestionnaireProgress } from '@spartan-ng/brain/questionnaire-next';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: '[hlmQuestionnaireProgress],[hlm-questionnaire-progress]',
	exportAs: 'hlmQuestionnaireProgress',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnQuestionnaireProgress, inputs: ['aria-label', 'valueText'] }],
	host: {
		'data-slot': 'questionnaire-progress',
	},
	template: `
		<ng-content>
			{{ _progress.label() }}
		</ng-content>
	`,
})
export class HlmQuestionnaireProgress {
	protected readonly _progress = inject(BrnQuestionnaireProgress);

	public readonly current = this._progress.current;
	public readonly total = this._progress.total;
	public readonly first = this._progress.first;
	public readonly last = this._progress.last;
	public readonly label = this._progress.label;

	public readonly segments = this._progress.segments;

	constructor() {
		classes(
			() => 'spartan-questionnaire-progress text-muted-foreground min-h-lh w-fit min-w-[14ch] font-medium tabular-nums',
		);
	}
}
