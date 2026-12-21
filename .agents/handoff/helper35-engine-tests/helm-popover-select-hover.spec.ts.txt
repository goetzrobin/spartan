import {
	ChangeDetectionStrategy,
	Component,
	type EnvironmentProviders,
	type Provider,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { BrnSelectImports } from '@spartan-ng/brain/select-next';
import { userEvent } from 'vitest/browser';

const changeDetectionModes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

@Component({
	imports: [BrnPopoverImports, BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p data-testid="page" style="position: fixed; bottom: 0; right: 0">Page</p>
		<div brnPopover [modal]="false">
			<button brnPopoverTrigger openOnHover [delay]="0" [closeDelay]="0" data-testid="trigger">Popover</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popover">
				<button data-testid="inside">Inside</button>
				<div brnSelect value="apple" [modal]="selectModal()">
					<button brnSelectTrigger data-testid="select-trigger"><brn-select-value /></button>
					<div brnSelectPopup *brnSelectPortal data-testid="select">
						<div brnSelectItem value="apple">Apple</div>
						<div brnSelectItem value="banana">Banana</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class SelectHost {
	public readonly selectModal = signal(true);
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

const longerThanAnyClose = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

describe.each(changeDetectionModes)('BrnPopover opened by hover with a select in it (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<SelectHost>;

	beforeEach(async () => {
		await userEvent.unhover(document.body);
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(SelectHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openByHover(): Promise<void> {
		await userEvent.hover(get('trigger'));
		await until(fixture, () => find('popover') !== null);
	}

	async function openSelect(by: 'press' | 'keyboard' | 'click'): Promise<void> {
		switch (by) {
			case 'press': {
				await userEvent.click(get('select-trigger'));
				return;
			}
			case 'keyboard': {
				get('select-trigger').focus();
				await userEvent.keyboard('{Enter}');
				return;
			}
			case 'click': {
				get('select-trigger').click();
				return;
			}
		}
	}

	it.each([
		{ kind: 'modal', modal: true, by: 'press' },
		{ kind: 'modal', modal: true, by: 'keyboard' },
		{ kind: 'modal', modal: true, by: 'click' },
		{ kind: 'non-modal', modal: false, by: 'press' },
		{ kind: 'non-modal', modal: false, by: 'keyboard' },
		{ kind: 'non-modal', modal: false, by: 'click' },
	] as const)(
		'currently closes a hover-opened popover when the pointer leaves it for a select popup opened inside it ($kind, by $by) [root-102]',
		async ({ modal, by }) => {
			fixture.componentInstance.selectModal.set(modal);
			await openByHover();
			await userEvent.hover(get('inside'));

			await openSelect(by);
			await until(fixture, () => get('select-trigger').getAttribute('aria-expanded') === 'true');
			await longerThanAnyClose();
			await settle(fixture);
			expect(find('popover')).not.toBeNull();

			await userEvent.hover(get('select'));
			await longerThanAnyClose();
			await settle(fixture);

			expect(find('popover')).not.toBeNull();
			expect(find('select')).not.toBeNull();
		},
	);

	it('closes when the pointer moves on the page after a modal select was dismissed, with the pointer resting on the trigger before', async () => {
		await openByHover();
		await openSelect('keyboard');
		await longerThanAnyClose();
		await settle(fixture);
		const { left, top } = get('trigger').getBoundingClientRect();
		expect(document.elementFromPoint(left + 5, top + 5)?.hasAttribute('data-brn-popover-backdrop')).toBe(true);
		await userEvent.hover(document.body, { position: { x: 300, y: 500 } });
		await settle(fixture);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => get('select-trigger').getAttribute('aria-expanded') === 'false');
		await userEvent.hover(get('page'));
		await longerThanAnyClose();
		await settle(fixture);
		expect(find('popover')).toBeNull();
	});

	it('closes when the pointer moves on the page after a modal select inside it was dismissed with the pointer outside', async () => {
		await openByHover();
		await userEvent.hover(get('inside'));
		await openSelect('keyboard');
		await until(fixture, () => get('select-trigger').getAttribute('aria-expanded') === 'true');
		await userEvent.hover(document.body, { position: { x: 300, y: 500 } });
		await settle(fixture);
		expect(find('popover')).not.toBeNull();

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => get('select-trigger').getAttribute('aria-expanded') === 'false');
		expect(find('popover')).not.toBeNull();
		await userEvent.hover(get('page'));

		await until(fixture, () => find('popover') === null);
	});
});
