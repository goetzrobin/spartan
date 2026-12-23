import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	inject,
	viewChild,
	ViewContainerRef,
	type TemplateRef,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnAccordionImports } from '../index';
import { settle } from './brn-accordion-testing.test';

const content = { alive: 0, created: 0 };

@Component({ selector: 'brn-test-content', template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class Content {
	constructor() {
		content.alive += 1;
		content.created += 1;
		inject(DestroyRef).onDestroy(() => {
			content.alive -= 1;
		});
	}
}

@Component({
	imports: [BrnAccordionImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container #place />
		<ng-template #whole>
			<div brnAccordion (valueChange)="remove()">
				<div brnAccordionItem value="a">
					<h3 brnAccordionHeader><button brnAccordionTrigger data-press>T</button></h3>
					<div *brnAccordionPresence brnAccordionPanel><brn-test-content /></div>
				</div>
			</div>
		</ng-template>
		<ng-template #lazy>
			<div brnAccordion (valueChange)="remove()">
				<div brnAccordionItem value="a">
					<h3 brnAccordionHeader><button brnAccordionTrigger data-press>T</button></h3>
					<div brnAccordionPanel>
						<ng-template brnAccordionPanelLazy><brn-test-content /></ng-template>
					</div>
				</div>
			</div>
		</ng-template>
	`,
})
class Host {
	public readonly place = viewChild.required('place', { read: ViewContainerRef });
	public readonly whole = viewChild.required<TemplateRef<unknown>>('whole');
	public readonly lazy = viewChild.required<TemplateRef<unknown>>('lazy');

	public remove(): void {
		this.place().clear();
	}
}

describe('an accordion removed by the app while it hears the change', () => {
	beforeEach(() => {
		content.alive = 0;
		content.created = 0;
	});

	it.each(['a presence', 'lazy content'])('leaves no content behind (%s)', async (template) => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		const host = fixture.componentInstance;
		host.place().createEmbeddedView(template === 'a presence' ? host.whole() : host.lazy());
		await settle(fixture);
		document.querySelector<HTMLElement>('[data-press]')?.click();
		await settle(fixture);
		expect(host.place().length).toBe(0);
		expect(document.querySelector('brn-test-content')).toBeNull();
		expect(content.alive).toBe(0);
		expect(content.created).toBe(0);
	});
});
