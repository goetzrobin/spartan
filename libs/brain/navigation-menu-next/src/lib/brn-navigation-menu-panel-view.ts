import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, type TemplateRef, computed, input } from '@angular/core';

@Component({
	selector: 'brn-navigation-menu-kept-panel',
	imports: [NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[attr.hidden]': 'hidden() ? "" : null',
		'[style.display]': '_display()',
	},
	template: `
		<ng-container [ngTemplateOutlet]="template()()" />
	`,
})
export class BrnNavigationMenuKeptPanel {
	public readonly template = input.required<() => TemplateRef<unknown> | null>();
	public readonly hidden = input.required<boolean>();
	protected readonly _display = computed(() => (this.hidden() ? 'none' : 'contents'));
}
