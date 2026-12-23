import { ChangeDetectionStrategy, Component, type OnDestroy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnTabsImports } from '../index';
import { settle } from './brn-tabs-testing.test';

const broken = { now: false, both: false };

@Component({ selector: 'brn-test-content', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class Content implements OnDestroy {
	ngOnDestroy(): void {
		if (broken.now) throw new Error('content failed');
	}
}

@Component({ selector: 'brn-test-other', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class Other implements OnDestroy {
	ngOnDestroy(): void {
		if (broken.both) throw new Error('other content failed');
	}
}

@Component({
	imports: [BrnTabsImports, Content, Other],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs (valueChange)="changes.push($event)">
			<div brnTabsList aria-label="Tabs">
				<button brnTabsTrigger [value]="0" disabled>Zero</button>
				<button brnTabsTrigger [value]="1">One</button>
			</div>
			<div *brnTabsPresence="0" brnTabsPanel><brn-test-content /></div>
			<div *brnTabsPresence="0" brnTabsPanel data-testid="also-zero"><brn-test-other /></div>
			<div *brnTabsPresence="1" brnTabsPanel data-testid="one">One</div>
		</div>
	`,
})
class Unset {
	public readonly changes: unknown[] = [];
}

describe.each([{ throws: false }, { throws: true }])(
	'tabs that select their first enabled tab while the content of the disabled one throws: $throws',
	({ throws }) => {
		afterEach(() => {
			broken.now = false;
		});

		async function selected() {
			broken.now = throws;
			const fixture = TestBed.createComponent(Unset);
			const check = () => {
				fixture.detectChanges();
			};
			if (throws) expect(check).toThrow('content failed');
			else check();
			broken.now = false;
			for (let pass = 0; pass < 3; pass++) await settle(fixture);
			return fixture.componentInstance;
		}

		it('reports the selection', async () => {
			expect((await selected()).changes).toEqual([1]);
		});

		it('shows the panel of the selected tab only', async () => {
			await selected();
			expect(document.querySelectorAll('[data-testid="one"]')).toHaveLength(1);
			expect(document.querySelectorAll('[data-testid="also-zero"]')).toHaveLength(0);
		});
	},
);

it('lets the errors of two contents out together and still reports the selection', async () => {
	broken.now = true;
	broken.both = true;
	const fixture = TestBed.createComponent(Unset);
	const thrown: unknown[] = [];
	try {
		fixture.detectChanges();
	} catch (error) {
		thrown.push(error);
	}
	broken.now = false;
	broken.both = false;
	expect(thrown).toEqual([expect.any(AggregateError)]);
	expect(thrown.flatMap((error) => (error instanceof AggregateError ? error.errors : [])).map(String)).toEqual([
		'Error: content failed',
		'Error: other content failed',
	]);
	for (let pass = 0; pass < 3; pass++) await settle(fixture);
	expect(fixture.componentInstance.changes).toEqual([1]);
	expect(document.querySelectorAll('[role="tabpanel"]')).toHaveLength(1);
});
