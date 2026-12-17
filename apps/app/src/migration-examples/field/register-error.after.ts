import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BrnFieldError } from '@spartan-ng/brain/field-next';

@Component({
	selector: 'spartan-error',
	imports: [BrnFieldError],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents', '[attr.id]': 'null' },
	template: `
		<div brnFieldError role="alert" [class]="'spartan-error ' + class()" [id]="id()" [match]="validator()">
			<ng-content />
		</div>
	`,
})
export class FieldMessage {
	public readonly class = input('');
	public readonly id = input<string | null>(null);
	public readonly validator = input<string>();
}
