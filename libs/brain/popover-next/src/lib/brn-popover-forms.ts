import {
	Directive,
	type OnChanges,
	type Provider,
	type SimpleChanges,
	TemplateRef,
	ViewContainerRef,
	inject,
	input,
	untracked,
} from '@angular/core';
import { ControlContainer, type NgForm } from '@angular/forms';

export function provideBrnPopoverFormIsolation(): Provider {
	return { provide: ControlContainer, useValue: null };
}

@Directive({
	selector: '[brnIsolateForm]',
	providers: [provideBrnPopoverFormIsolation()],
})
export class BrnIsolateForm {}

@Directive({
	selector: '[brnJoinForm]',
	providers: [{ provide: ControlContainer, useFactory: () => untracked(inject(BrnJoinForm).form) }],
})
export class BrnJoinForm implements OnChanges {
	public readonly form = input.required<NgForm>({ alias: 'brnJoinForm' });

	private readonly _template = inject(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);

	ngOnChanges(changes: SimpleChanges<BrnJoinForm>): void {
		if (changes.form?.firstChange !== true) {
			throw new Error(
				'brnJoinForm: the joined form cannot change. ' +
					'The content joins the form once, when it is created. ' +
					'Fix: destroy the content and create it again, for example with `@if`, to join another form.',
			);
		}
		this._viewContainer.createEmbeddedView(this._template);
	}
}
