import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnCommandImports } from '../index';
import { one, selected, settle, shown, type } from './brn-command-testing.test';

@Component({
	imports: [BrnCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCommand>
			<input brnCommandInput placeholder="Search…" />
			<div brnCommandList>
				<div brnCommandEmpty>No results.</div>
				@if (!unmount()) {
					<div brnCommandItem [forceMount]="forceMount()">A</div>
				}
				@if (many()) {
					<div brnCommandItem>1</div>
					<div brnCommandItem>2</div>
					<div brnCommandItem>3</div>
				}
				@if (mount()) {
					<div brnCommandItem>B</div>
				}
			</div>
		</div>
	`,
})
class ItemHost {
	public readonly unmount = signal(false);
	public readonly mount = signal(false);
	public readonly many = signal(false);
	public readonly forceMount = signal(false);
}

@Component({
	imports: [BrnCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="increment" (click)="count.set(count() + 1)">Increment count</button>
		<div brnCommand>
			<input brnCommandInput placeholder="Search…" />
			<div brnCommandList>
				<div brnCommandEmpty>No results.</div>
				<div brnCommandItem [value]="'Item A ' + count()">Item A {{ count() }}</div>
				<div brnCommandItem [value]="'Item B ' + count()">Item B {{ count() }}</div>
			</div>
		</div>
	`,
})
class ItemAdvancedHost {
	public readonly count = signal(0);
}

async function render() {
	const fixture = TestBed.createComponent(ItemHost);
	await settle(fixture);
	return fixture;
}

describe('command: item', () => {
	it('filters an item mounted while searching that matches [cmdk-15]', async () => {
		const fixture = await render();
		await type(fixture, 'b');
		expect(shown('[brnCommandItem]')).toHaveLength(0);
		fixture.componentInstance.mount.set(true);
		await settle(fixture);
		expect(shown('[brnCommandItem]').map((item) => item.textContent?.trim())).toEqual(['B']);
	});

	it('hides an item mounted while searching that does not match [cmdk-16]', async () => {
		const fixture = await render();
		await type(fixture, 'z');
		expect(shown('[brnCommandItem]')).toHaveLength(0);
		fixture.componentInstance.mount.set(true);
		await settle(fixture);
		expect(shown('[brnCommandItem]')).toHaveLength(0);
	});

	it('highlights the next item when the highlighted one unmounts [cmdk-17]', async () => {
		const fixture = await render();
		fixture.componentInstance.mount.set(true);
		await settle(fixture);
		expect(selected()?.textContent?.trim()).toBe('A');
		fixture.componentInstance.unmount.set(true);
		await settle(fixture);
		expect(shown('[brnCommandItem]')).toHaveLength(1);
		expect(selected()?.textContent?.trim()).toBe('B');
	});

	it('shows no item once the only result unmounts [cmdk-18]', async () => {
		const fixture = await render();
		fixture.componentInstance.unmount.set(true);
		await settle(fixture);
		expect(shown('[brnCommandItem]')).toHaveLength(0);
	});

	it('hides the empty part once an item mounts [cmdk-19]', async () => {
		const fixture = await render();
		fixture.componentInstance.unmount.set(true);
		await settle(fixture);
		expect(shown('[brnCommandEmpty]')).toHaveLength(1);
		fixture.componentInstance.mount.set(true);
		await settle(fixture);
		expect(shown('[brnCommandEmpty]')).toHaveLength(0);
		expect(shown('[brnCommandItem]')).toHaveLength(1);
	});

	it('keeps the highlight when new items mount [cmdk-20]', async () => {
		const fixture = await render();
		fixture.componentInstance.mount.set(true);
		await settle(fixture);
		await userEvent.click(one('[brnCommandItem][data-value="B"]'));
		await settle(fixture);
		expect(selected()?.textContent?.trim()).toBe('B');
		fixture.componentInstance.many.set(true);
		await settle(fixture);
		expect(selected()?.textContent?.trim()).toBe('B');
	});

	it('keeps an item with forceMount shown although the search does not match it [cmdk-21]', async () => {
		const fixture = await render();
		fixture.componentInstance.forceMount.set(true);
		await settle(fixture);
		await type(fixture, 'z');
		expect(shown('[brnCommandItem]')).toHaveLength(1);
	});
});

describe('command: item advanced', () => {
	it('re-matches the items when a re-render changes their value [cmdk-22]', async () => {
		const fixture = TestBed.createComponent(ItemAdvancedHost);
		await settle(fixture);
		expect(shown('[brnCommandItem]')).toHaveLength(2);
		await type(fixture, '2');
		await userEvent.click(one('[data-testid="increment"]'));
		await settle(fixture);
		expect(shown('[brnCommandItem]')).toHaveLength(0);
		await userEvent.click(one('[data-testid="increment"]'));
		await settle(fixture);
		expect(shown('[brnCommandItem]')).toHaveLength(2);
	});
});
