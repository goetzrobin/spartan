import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { screen } from '@testing-library/angular';
import { BrnAccordion, BrnAccordionImports } from '../index';
import { settle } from './brn-accordion-testing.test';

const broken = { now: false };

@Component({ selector: 'brn-test-content', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class Content {
	constructor() {
		if (broken.now) throw new Error('content failed');
	}
}

@Component({
	imports: [BrnAccordionImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion [defaultValue]="opened()" [multiple]="multiple()" (valueChange)="changed($event)">
			<div brnAccordionItem value="first">
				<h3 brnAccordionHeader><button brnAccordionTrigger>First</button></h3>
				<div *brnAccordionPresence brnAccordionPanel><brn-test-content /></div>
			</div>
			<div brnAccordionItem value="later">
				<h3 brnAccordionHeader><button brnAccordionTrigger>Later</button></h3>
				<div *brnAccordionPresence brnAccordionPanel data-testid="later">Later</div>
			</div>
		</div>
	`,
})
class Panels {
	public readonly accordion = viewChild.required(BrnAccordion);
	public readonly opened = signal<readonly string[]>([]);
	public readonly multiple = signal(false);
	public readonly changes: unknown[] = [];
	public readonly mounted: boolean[] = [];

	public changed(value: readonly unknown[]): void {
		this.changes.push(value);
		this.mounted.push(screen.queryByTestId('later') !== null);
	}
}

@Component({
	imports: [BrnAccordionImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion multiple>
			<div brnAccordionItem value="first">
				<div brnAccordionPanel>
					<ng-template brnAccordionPanelLazy><brn-test-content /></ng-template>
				</div>
			</div>
			<div brnAccordionItem value="later">
				<div brnAccordionPanel>
					<ng-template brnAccordionPanelLazy><span data-testid="later">Later</span></ng-template>
				</div>
			</div>
		</div>
	`,
})
class Lazy {
	public readonly accordion = viewChild.required(BrnAccordion);
}

function statusOf(name: string): (string | null)[] {
	const panel = screen.getByTestId(name);
	return ['data-open', 'data-closed', 'data-starting-style', 'data-ending-style'].filter((mark) =>
		panel.hasAttribute(mark),
	);
}

it('emits the change first and creates the panel after it, in the same click', async () => {
	const fixture = TestBed.createComponent(Panels);
	await settle(fixture);
	screen.getByRole('button', { name: 'Later' }).click();
	expect(fixture.componentInstance.changes).toEqual([['later']]);
	expect(fixture.componentInstance.mounted).toEqual([false]);
	expect(screen.queryByTestId('later')).not.toBeNull();
});

describe.each([{ throws: false }, { throws: true }])(
	'an accordion whose first panel throws while it is created: $throws',
	({ throws }) => {
		const errors: string[] = [];
		const failed = (event: ErrorEvent): void => {
			event.preventDefault();
			event.stopImmediatePropagation();
			errors.push(event.message);
		};

		beforeEach(() => {
			errors.length = 0;
			window.addEventListener('error', failed, { capture: true });
		});

		afterEach(() => {
			window.removeEventListener('error', failed, { capture: true });
		});

		const seen = (broken: boolean) => (broken ? new Set([expect.stringContaining('content failed')]) : new Set());

		afterEach(() => {
			broken.now = false;
		});

		it('closes and unmounts the item after it', async () => {
			const fixture = TestBed.createComponent(Panels);
			fixture.componentInstance.opened.set(['later']);
			await settle(fixture);
			expect(screen.queryByTestId('later')).not.toBeNull();

			broken.now = throws;
			screen.getByRole('button', { name: 'First' }).click();
			await settle(fixture, 6);
			expect(new Set(errors)).toEqual(seen(throws));
			expect(fixture.componentInstance.changes).toEqual([['first']]);
			expect(screen.getByRole('button', { name: 'Later' })).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByTestId('later')).toBeNull();
		});

		it('has its panel after it was closed and is opened again', async () => {
			const fixture = TestBed.createComponent(Panels);
			await settle(fixture);
			broken.now = throws;
			const first = screen.getByRole('button', { name: 'First' });
			first.click();
			await settle(fixture, 6);
			expect(document.querySelectorAll('brn-test-content')).toHaveLength(throws ? 0 : 1);
			broken.now = false;
			first.click();
			await settle(fixture, 6);
			first.click();
			await settle(fixture, 6);
			expect(document.querySelectorAll('brn-test-content')).toHaveLength(1);
		});

		it('opens the item after it when both open together', async () => {
			const fixture = TestBed.createComponent(Panels);
			fixture.componentInstance.multiple.set(true);
			await settle(fixture);

			broken.now = throws;
			const attempt = () => {
				fixture.componentInstance.accordion().openAll();
			};
			if (throws) expect(attempt).toThrow('content failed');
			else attempt();
			await settle(fixture, 6);
			expect(fixture.componentInstance.changes).toEqual([['first', 'later']]);
			expect(statusOf('later')).toEqual(['data-open']);
		});

		it('renders the lazy content of the item after it when both open together', async () => {
			const fixture = TestBed.createComponent(Lazy);
			await settle(fixture);

			broken.now = throws;
			const attempt = () => {
				fixture.componentInstance.accordion().openAll();
			};
			if (throws) expect(attempt).toThrow('content failed');
			else attempt();
			await settle(fixture, 6);
			expect(screen.queryByTestId('later')).not.toBeNull();
		});

		it('creates lazy content one time only, also when that failed', async () => {
			const fixture = TestBed.createComponent(Lazy);
			await settle(fixture);
			const accordion = fixture.componentInstance.accordion();

			broken.now = throws;
			const attempt = () => {
				accordion.openAll();
			};
			if (throws) expect(attempt).toThrow('content failed');
			else attempt();
			await settle(fixture, 6);
			broken.now = false;
			accordion.closeAll();
			await settle(fixture, 6);
			accordion.openAll();
			await settle(fixture, 6);
			expect(document.querySelectorAll('brn-test-content')).toHaveLength(throws ? 0 : 1);
		});
	},
);
