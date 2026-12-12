import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle } from './brn-menu-testing';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="true" [disabled]="disabled()" (openChange)="opens.push($event)">
			<button brnMenuTrigger data-testid="trigger">Edit</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="alpha" (click)="clicks.push('alpha')">Alpha</div>
				<div brnMenuItem data-testid="beta" (click)="clicks.push('beta')">Beta</div>
				<div brnMenuCheckboxItem data-testid="checkbox-item">Checkbox item</div>
				<div brnMenuRadioGroup>
					<div brnMenuRadioItem value="radio" data-testid="radio-item">Radio item</div>
				</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger [openOnHover]="false" data-testid="submenu-trigger">Submenu</div>
					<div brnMenuContent *brnMenuPortal data-testid="submenu-popup">
						<div brnMenuItem>Nested item</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class DisabledRootHost {
	public readonly disabled = signal(true);
	public readonly opens: boolean[] = [];
	public readonly clicks: string[] = [];
}

describe('BrnMenu disabled', () => {
	let fixture: ComponentFixture<DisabledRootHost>;
	let host: DisabledRootHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(DisabledRootHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('marks items as disabled when controlled open [menu-94]', () => {
		expect(get('alpha').hasAttribute('data-disabled')).toBe(true);
		expect(get('checkbox-item').hasAttribute('data-disabled')).toBe(true);
		expect(get('radio-item').hasAttribute('data-disabled')).toBe(true);
		expect(get('trigger').hasAttribute('disabled')).toBe(true);
	});

	it('enables the items again once the menu is enabled', async () => {
		host.disabled.set(false);
		await settle(fixture);
		expect(get('alpha').hasAttribute('data-disabled')).toBe(false);
		expect(get('trigger').hasAttribute('disabled')).toBe(false);
	});

	it('does not highlight items with text navigation when controlled open [menu-95]', async () => {
		get('alpha').focus();
		await userEvent.keyboard('b');
		await settle(fixture);
		expect(get('beta').hasAttribute('data-highlighted')).toBe(false);
		expect(focused()).not.toBe('beta');
	});

	it('does not close or activate items when controlled open [menu-96]', async () => {
		await userEvent.click(get('alpha'), { force: true });
		await settle(fixture);
		expect(host.clicks).toEqual([]);
		expect(host.opens).toEqual([]);
		expect(find('menu')).not.toBeNull();
	});

	it('disables submenu triggers when controlled open [menu-97]', async () => {
		const trigger = get('submenu-trigger');
		expect(trigger.hasAttribute('data-disabled')).toBe(true);
		await userEvent.click(trigger, { force: true });
		await settle(fixture);
		expect(find('submenu-popup')).toBeNull();
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="true">
			<button brnMenuTrigger disabled data-testid="trigger">Edit</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div brnMenuGroup data-testid="group">
					<div brnMenuGroupLabel data-testid="label">Test group</div>
				</div>
				<div brnMenuGroup data-testid="named-group">
					<div brnMenuGroupLabel id="test-group" [aria-hidden]="null" data-testid="named-label">Named group</div>
				</div>
				<div brnMenuGroup data-testid="bound-group">
					<div brnMenuGroupLabel [id]="boundId()">Bound group</div>
				</div>
				<div brnMenuRadioGroup data-testid="radio-group">
					<div brnMenuGroupLabel id="test-radio-group">Radio group</div>
					<div brnMenuRadioItem value="one">One</div>
				</div>
				<div brnMenuGroup data-testid="swapped-group">
					@if (labels() !== 'new') {
						<div brnMenuGroupLabel id="old-label">Old</div>
					}
					@if (labels() !== 'old') {
						<div brnMenuGroupLabel id="new-label">New</div>
					}
				</div>
				<div brnMenuRadioGroup data-testid="unnamed-radio-group">
					<span brnMenuGroupLabel data-testid="unnamed-radio-label">Unnamed</span>
					<div brnMenuRadioItem value="two">Two</div>
				</div>
				<div brnMenuGroup data-testid="outer-group">
					<div brnMenuGroupLabel id="outer-label">Outer</div>
					<div brnMenuGroup data-testid="inner-group">
						<div brnMenuGroupLabel id="inner-label">Inner</div>
					</div>
				</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger disabled data-testid="submenu-trigger">Open submenu</div>
					<div brnMenuContent *brnMenuPortal data-testid="submenu-popup">
						<div brnMenuItem>2.1</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class PartsHost {
	public readonly boundId = signal('custom');
	public readonly labels = signal<'old' | 'both' | 'new'>('old');
}

describe('BrnMenu parts', () => {
	let fixture: ComponentFixture<PartsHost>;
	let host: PartsHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(PartsHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('hides a group label from the accessibility tree by default [menu-386]', () => {
		expect(get('label').getAttribute('aria-hidden')).toBe('true');
	});

	it('lets a consumer remove aria-hidden from a group label [menu-387]', () => {
		expect(get('named-label').hasAttribute('aria-hidden')).toBe(false);
	});

	it("references the provided id in the group's aria-labelledby [menu-389]", () => {
		expect(get('named-group').getAttribute('aria-labelledby')).toBe('test-group');
	});

	it("references the provided id in the radio group's aria-labelledby [menu-391]", () => {
		expect(get('radio-group').getAttribute('aria-labelledby')).toBe('test-radio-group');
	});

	it('labels the group with the id bound on the label host and follows it [menu-394]', async () => {
		expect(get('bound-group').getAttribute('aria-labelledby')).toBe('custom');
		host.boundId.set('renamed');
		await settle(fixture);
		expect(get('bound-group').getAttribute('aria-labelledby')).toBe('renamed');
	});

	it('does not let an older label clear a newer label when it goes [menu-393]', async () => {
		expect(get('swapped-group').getAttribute('aria-labelledby')).toBe('old-label');
		host.labels.set('both');
		await settle(fixture);
		expect(get('swapped-group').getAttribute('aria-labelledby')).toBe('new-label');
		host.labels.set('new');
		await settle(fixture);
		expect(get('swapped-group').getAttribute('aria-labelledby')).toBe('new-label');
	});

	it('labels a radio group, which is a group, with the generated id of its label [menu-392]', () => {
		const id = get('unnamed-radio-label').id;
		expect(id).not.toBe('');
		expect(get('unnamed-radio-group').getAttribute('role')).toBe('group');
		expect(get('unnamed-radio-group').getAttribute('aria-labelledby')).toBe(id);
	});

	it('labels each of two nested groups with its own label', () => {
		expect(get('outer-group').getAttribute('aria-labelledby')).toBe('outer-label');
		expect(get('inner-group').getAttribute('aria-labelledby')).toBe('inner-label');
	});

	it('renders a radio group as a group [menu-486]', () => {
		expect(get('radio-group').getAttribute('role')).toBe('group');
	});

	it('renders a disabled trigger as a disabled button [menu-544]', () => {
		expect((get('trigger') as HTMLButtonElement).disabled).toBe(true);
	});

	it('renders a disabled submenu trigger with the disabled attributes [menu-535]', () => {
		const trigger = get('submenu-trigger');
		expect(trigger.hasAttribute('data-disabled')).toBe(true);
		expect(trigger.getAttribute('aria-disabled')).toBe('true');
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="true">
			<button brnMenuTrigger>Open</button>
			<div brnMenuContent *brnMenuPortal>
				<div brnMenuGroup data-testid="empty-id-group">
					<div brnMenuGroupLabel [id]="emptyId()">Empty id</div>
				</div>
				<div brnMenuGroup data-testid="unset-id-group">
					<div brnMenuGroupLabel [id]="undefined">Unset id</div>
				</div>
				<div brnMenuGroup data-testid="removed-label-group">
					@if (showLabel()) {
						<div brnMenuGroupLabel id="removable">Removable</div>
					}
				</div>
			</div>
		</div>
	`,
})
class LabelIdHost {
	public readonly emptyId = signal('');
	public readonly showLabel = signal(true);
}

function namesOnlyPresentIds(group: HTMLElement): boolean {
	const names = (group.getAttribute('aria-labelledby') ?? '').split(' ').filter(Boolean);
	return names.every((name) => document.getElementById(name) !== null);
}

describe('BrnMenuGroup label references', () => {
	it('does not reference a missing id when the render element removes it [menu-395]', async () => {
		const fixture = TestBed.createComponent(LabelIdHost);
		await settle(fixture);
		for (const id of ['empty-id-group', 'unset-id-group', 'removed-label-group']) {
			expect(namesOnlyPresentIds(get(id))).toBe(true);
		}
		for (const id of ['empty-id-group', 'unset-id-group']) {
			const label = get(id).querySelector('[brnMenuGroupLabel]');
			expect(label?.id).not.toBe('');
			expect(get(id).getAttribute('aria-labelledby')).toBe(label?.id);
		}
		fixture.componentInstance.showLabel.set(false);
		await settle(fixture);
		expect(get('removed-label-group').hasAttribute('aria-labelledby')).toBe(false);
		fixture.destroy();
	});
});
