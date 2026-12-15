import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { brnOptionalId } from '@spartan-ng/brain/core';
import { BrnFieldError } from '@spartan-ng/brain/field-next';
import { hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';

@Component({
	selector: 'hlm-field-error',
	exportAs: 'hlmFieldError',
	imports: [BrnFieldError],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'contents',
		'[attr.id]': 'null',
	},
	template: `
		<div
			brnFieldError
			#error="brnFieldError"
			role="alert"
			data-slot="field-error"
			[class]="_computedClass()"
			[id]="id()"
			[match]="match()"
			[validator]="validator()"
			[forceShow]="forceShow()"
		>
			<ng-content>
				@if (error.messages().length > 1) {
					<ul class="ml-4 flex list-disc flex-col gap-1">
						@for (message of error.messages(); track message) {
							<li>{{ message }}</li>
						}
					</ul>
				} @else {
					{{ error.messages()[0] }}
				}
			</ng-content>
		</div>
	`,
})
export class HlmFieldError {
	public readonly userClass = input<ClassValue>('', { alias: 'class' });
	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptionalId });
	public readonly match = input<unknown>(false);
	public readonly validator = input<unknown>(false);
	public readonly forceShow = input<unknown>(false);

	protected readonly _computedClass = computed(() => hlm('spartan-field-error font-normal', this.userClass()));
}
