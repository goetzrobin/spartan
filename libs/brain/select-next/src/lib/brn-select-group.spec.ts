import { ChangeDetectionStrategy, Component, ErrorHandler, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [defaultOpen]="open()">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectGroup data-testid="fruits">
					@if (labels() === 'old' || labels() === 'both') {
						<div brnSelectGroupLabel [id]="oldId()" [aria-hidden]="labelHidden()">Fruits</div>
					}
					@if (labels() === 'new' || labels() === 'both') {
						<div brnSelectGroupLabel id="new-label">New</div>
					}
					<div brnSelectItem value="apple">apple</div>
					<div brnSelectItem value="banana">banana</div>
				</div>
				<div brnSelectSeparator></div>
				<div brnSelectGroup>
					<div brnSelectGroupLabel>Vegetables</div>
					<div brnSelectItem value="carrot">carrot</div>
					<div brnSelectItem value="leek">leek</div>
				</div>
			</div>
		</div>
	`,
})
class GroupHost {
	public readonly open = signal(true);
	public readonly labels = signal<'old' | 'both' | 'new' | 'none'>('old');
	public readonly oldId = signal<string | undefined>(undefined);
	public readonly labelHidden = signal<string | null | undefined>('true');
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect>
			<button brnSelectTrigger data-testid="orphan-trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal><div brnSelectGroupLabel>Fruits</div></div>
		</div>
	`,
})
class OrphanLabelHost {}

type Fixture = ComponentFixture<GroupHost>;

async function render(setup: (host: GroupHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(GroupHost);
	setup(fixture.componentInstance);
	await until(fixture, () => {
		if (fixture.componentInstance.open()) expect(document.querySelector('[role="group"]')).not.toBe(null);
	});
	return fixture;
}

function text(content: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="listbox"] *')).find(
		(element) => element.children.length === 0 && (element.textContent ?? '').trim() === content,
	);
	if (found === undefined) throw new Error(`Select group spec: no element shows "${content}".`);
	return found;
}

function option(name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
		(candidate) => (candidate.textContent ?? '').trim() === name,
	);
	if (found === undefined) throw new Error(`Select group spec: no option named "${name}".`);
	return found;
}

describe('<Select.Group />', () => {
	it('should render group with label [sel-85]', async () => {
		await render();

		expect(get('fruits').hasAttribute('aria-labelledby')).toBe(true);
		expect(text('Fruits').checkVisibility()).toBe(true);
	});

	it('should associate label with group [sel-86, nglb-60, nglb-62, nglb-81, nglb-82]', async () => {
		await render();

		const group = document.querySelectorAll('[role="group"]')[1];
		expect(get('fruits').getAttribute('role')).toBe('group');
		expect(text('Vegetables').id).not.toBe('');
		expect(group?.getAttribute('aria-labelledby')).toBe(text('Vegetables').id);
	});

	it('should not have aria-labelledby when no label is present [nglb-83]', async () => {
		await render((host) => host.labels.set('none'));

		expect(get('fruits').getAttribute('role')).toBe('group');
		expect(get('fruits').hasAttribute('aria-labelledby')).toBe(false);
	});
});

describe('<Select.GroupLabel />', () => {
	it('is hidden from the accessibility tree by default [sel-76]', async () => {
		await render();

		expect(text('Fruits').getAttribute('aria-hidden')).toBe('true');
	});

	it('allows overriding aria-hidden [sel-77]', async () => {
		await render((host) => host.labelHidden.set(undefined));

		expect(text('Fruits').hasAttribute('aria-hidden')).toBe(false);
	});

	it('throws a descriptive error when rendered outside <Select.Group> [sel-78]', async () => {
		const errors: unknown[] = [];
		TestBed.configureTestingModule({
			providers: [{ provide: ErrorHandler, useValue: { handleError: (error: unknown) => errors.push(error) } }],
			rethrowApplicationErrors: false,
		});
		const fixture = TestBed.createComponent(OrphanLabelHost);
		await settle(fixture);
		await userEvent.click(get('orphan-trigger'));
		await settle(fixture);
		fixture.destroy();

		expect(errors.map((error) => (error instanceof Error ? error.message : String(error)))).toEqual([
			'BrnSelect: brnSelectGroupLabel must be placed inside an element with brnSelectGroup. ' +
				'The label names the group it is placed in. ' +
				'Fix: wrap it and its items in an element with `brnSelectGroup`.',
		]);
	});

	it('removes the group aria-labelledby attribute when unmounted [sel-79, nglb-85]', async () => {
		const fixture = await render((host) => host.oldId.set('group-label'));
		expect(get('fruits').getAttribute('aria-labelledby')).toBe('group-label');

		fixture.componentInstance.labels.set('none');
		await settle(fixture);

		expect(document.querySelector('#group-label')).toBe(null);
		expect(get('fruits').hasAttribute('aria-labelledby')).toBe(false);
	});

	it('does not let an older label cleanup clear a newer label [sel-80]', async () => {
		const fixture = await render((host) => host.oldId.set('old-label'));
		expect(get('fruits').getAttribute('aria-labelledby')).toBe('old-label');

		fixture.componentInstance.labels.set('both');
		await settle(fixture);
		expect(get('fruits').getAttribute('aria-labelledby')).toBe('new-label');

		fixture.componentInstance.labels.set('new');
		await settle(fixture);
		expect(get('fruits').getAttribute('aria-labelledby')).toBe('new-label');
	});
});

describe('<Select.Popup /> groups', () => {
	it('navigates across groups without stopping on labels or separators [sel-348]', async () => {
		const fixture = await render((host) => host.open.set(false));
		get('trigger').focus();

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(option('apple'));
		});

		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(option('carrot'));
		});

		await userEvent.keyboard('{End}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(option('leek'));
		});

		await userEvent.keyboard('{Home}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(option('apple'));
		});
	});
});
