import { ChangeDetectionStrategy, Component, type OnDestroy, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { screen } from '@testing-library/angular';
import { BrnAccordionImports } from '../index';
import { settle } from './brn-accordion-testing.test';

const broken = { now: false };

@Component({ selector: 'brn-test-content', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class Content implements OnDestroy {
	ngOnDestroy(): void {
		if (broken.now) throw new Error('content failed');
	}
}

@Component({
	imports: [BrnAccordionImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion multiple [keepMounted]="keeps()">
			<div brnAccordionItem value="first">
				<h3 brnAccordionHeader><button brnAccordionTrigger>First</button></h3>
				<div *brnAccordionPresence brnAccordionPanel data-testid="first"><brn-test-content /></div>
			</div>
			<div brnAccordionItem value="second">
				<h3 brnAccordionHeader><button brnAccordionTrigger>Second</button></h3>
				<div *brnAccordionPresence brnAccordionPanel data-testid="second">Second</div>
			</div>
			<div brnAccordionItem value="third">
				<h3 brnAccordionHeader><button brnAccordionTrigger>Third</button></h3>
				<div *brnAccordionPresence brnAccordionPanel data-testid="third">Third</div>
			</div>
		</div>
	`,
})
class Kept {
	public readonly keeps = signal(true);
}

function count(name: string): number {
	return screen.queryAllByTestId(name).length;
}

describe.each([{ throws: false }, { throws: true }])(
	'an accordion that stops keeping its panels while the content of the first throws: $throws',
	({ throws }) => {
		afterEach(() => {
			broken.now = false;
		});

		async function dropped() {
			const fixture = TestBed.createComponent(Kept);
			await settle(fixture);
			expect(['first', 'second', 'third'].map(count)).toEqual([1, 1, 1]);
			broken.now = throws;
			fixture.componentInstance.keeps.set(false);
			const check = () => {
				fixture.detectChanges();
			};
			if (throws) expect(check).toThrow('content failed');
			else check();
			broken.now = false;
			await settle(fixture, 6);
			return fixture;
		}

		it('takes the panels of the items after it away', async () => {
			await dropped();
			expect(['second', 'third'].map(count)).toEqual([0, 0]);
		});

		it('has one panel for each item that is opened again', async () => {
			const fixture = await dropped();
			for (const name of ['First', 'Second', 'Third']) screen.getByRole('button', { name }).click();
			await settle(fixture, 6);
			expect(['first', 'second', 'third'].map(count)).toEqual([1, 1, 1]);
		});
	},
);
