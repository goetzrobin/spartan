import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { get, settle } from './brn-combobox-testing.test';

type Labels = 'old' | 'both' | 'new';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [defaultOpen]="true">
			<input brnComboboxInput />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxGroup data-testid="group">
						@if (labels() !== 'new') {
							@if (shown()) {
								<div brnComboboxGroupLabel data-testid="old" [id]="labelId()" [aria-hidden]="null">Fruits</div>
							} @else {
								<div brnComboboxGroupLabel data-testid="old" [id]="labelId()">Fruits</div>
							}
						}
						@if (labels() !== 'old') {
							<div brnComboboxGroupLabel data-testid="new" id="new-label">Vegetables</div>
						}
						<div brnComboboxItem value="apple">Apple</div>
						<div brnComboboxItem value="banana">Banana</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class GroupHost {
	public readonly labels = signal<Labels>('old');
	public readonly labelId = signal<string | undefined>(undefined);
	public readonly shown = signal(false);
}

describe('BrnComboboxGroup and BrnComboboxGroupLabel', () => {
	let fixture: ComponentFixture<GroupHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(options: { labels?: Labels; labelId?: string; shown?: boolean } = {}) {
		fixture = TestBed.createComponent(GroupHost);
		const host = fixture.componentInstance;
		host.labels.set(options.labels ?? 'old');
		host.labelId.set(options.labelId);
		host.shown.set(options.shown ?? false);
		await settle(fixture);
	}

	it('wires to group aria-labelledby [cbx-74]', async () => {
		await mount();
		expect(get('group').getAttribute('aria-labelledby')).toBe(get('old').id);
		expect(get('old').id).not.toBe('');
	});

	it('is hidden from the accessibility tree by default [cbx-75]', async () => {
		await mount();
		expect(get('old').getAttribute('aria-hidden')).toBe('true');
	});

	it('allows overriding aria-hidden [cbx-76]', async () => {
		await mount({ shown: true });
		expect(get('old').hasAttribute('aria-hidden')).toBe(false);
	});

	it('uses provided id in aria-labelledby [cbx-77]', async () => {
		await mount({ labelId: 'test-group' });
		expect(get('group').getAttribute('aria-labelledby')).toBe('test-group');
	});

	it('does not let an older label cleanup clear a newer label [cbx-78]', async () => {
		await mount({ labelId: 'old-label' });
		expect(get('group').getAttribute('aria-labelledby')).toBe('old-label');
		fixture.componentInstance.labels.set('both');
		await settle(fixture);
		expect(get('group').getAttribute('aria-labelledby')).toBe('new-label');
		fixture.componentInstance.labels.set('new');
		await settle(fixture);
		expect(get('group').getAttribute('aria-labelledby')).toBe('new-label');
	});

	it('should render group with label [cbx-81]', async () => {
		await mount();
		expect(get('group').hasAttribute('aria-labelledby')).toBe(true);
		expect(get('old').checkVisibility()).toBe(true);
	});

	it('should associate label with group [cbx-82]', async () => {
		await mount({ labels: 'new' });
		expect(get('group').getAttribute('aria-labelledby')).toBe(get('new').id);
	});
});
