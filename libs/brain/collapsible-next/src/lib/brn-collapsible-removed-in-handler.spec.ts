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
import { BrnCollapsibleImports } from '../index';
import { settle } from './brn-collapsible-testing.test';

const content = { alive: 0, created: 0 };

@Component({ selector: 'brn-test-content', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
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
	imports: [BrnCollapsibleImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container #place />
		<ng-template #whole>
			<div brnCollapsible (openChange)="remove()">
				<button brnCollapsibleTrigger data-press>T</button>
				<div *brnCollapsiblePresence brnCollapsiblePanel><brn-test-content /></div>
			</div>
		</ng-template>
	`,
})
class Host {
	public readonly place = viewChild.required('place', { read: ViewContainerRef });
	public readonly whole = viewChild.required<TemplateRef<unknown>>('whole');

	public remove(): void {
		this.place().clear();
	}
}

describe('a collapsible removed by the app while it hears the change', () => {
	beforeEach(() => {
		content.alive = 0;
		content.created = 0;
	});

	it('leaves no content behind', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		const host = fixture.componentInstance;
		host.place().createEmbeddedView(host.whole());
		await settle(fixture);
		document.querySelector<HTMLElement>('[data-press]')?.click();
		await settle(fixture);
		expect(host.place().length).toBe(0);
		expect(document.querySelector('brn-test-content')).toBeNull();
		expect(content.alive).toBe(0);
		expect(content.created).toBe(0);
	});
});
