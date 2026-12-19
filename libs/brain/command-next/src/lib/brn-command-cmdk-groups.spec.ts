import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCommandImports } from '../index';
import { one, settle, type } from './brn-command-testing.test';

@Component({
	imports: [BrnCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCommand [search]="search()" (searchChange)="search.set($event)">
			<input brnCommandInput placeholder="Search…" />
			<div brnCommandList>
				<div brnCommandEmpty>No results.</div>
				<div brnCommandGroup data-testid="Animals">
					<div brnCommandGroupLabel>Animals</div>
					<div brnCommandItem>Giraffe</div>
					<div brnCommandItem>Chicken</div>
				</div>
				<div brnCommandGroup data-testid="Letters" [forceMount]="forceMount()">
					<div brnCommandGroupLabel>Letters</div>
					<div brnCommandItem>A</div>
					<div brnCommandItem>B</div>
					<div brnCommandItem>Z</div>
				</div>
				@if (search()) {
					<div brnCommandGroup data-testid="Numbers">
						<div brnCommandGroupLabel>Numbers</div>
						<div brnCommandItem>One</div>
						<div brnCommandItem>Two</div>
						<div brnCommandItem>Three</div>
					</div>
				}
			</div>
		</div>
	`,
})
class GroupHost {
	public readonly search = signal('');
	public readonly forceMount = signal(false);
}

function groupShown(name: string): boolean {
	return document.querySelector<HTMLElement>(`[data-testid="${name}"]`)?.checkVisibility() ?? false;
}

async function render() {
	const fixture = TestBed.createComponent(GroupHost);
	await settle(fixture);
	return fixture;
}

describe('command: group', () => {
	it('shows and hides groups by whether one of their items matches [cmdk-12, cmd-8]', async () => {
		const fixture = await render();
		await type(fixture, 'z');
		expect(groupShown('Animals')).toBe(false);
		expect(groupShown('Letters')).toBe(true);
	});

	it('filters a group rendered once the search is set [cmdk-13]', async () => {
		const fixture = await render();
		expect(groupShown('Numbers')).toBe(false);
		await type(fixture, 't');
		expect(groupShown('Animals')).toBe(false);
		expect(groupShown('Letters')).toBe(false);
		expect(groupShown('Numbers')).toBe(true);
	});

	it('keeps a group with forceMount shown although none of its items matches [cmdk-14]', async () => {
		const fixture = await render();
		fixture.componentInstance.forceMount.set(true);
		await settle(fixture);
		await type(fixture, 'Giraffe');
		expect(groupShown('Letters')).toBe(true);
	});

	it('names each group by its label', async () => {
		await render();
		const group = one('[data-testid="Animals"]');
		expect(group.getAttribute('role')).toBe('group');
		expect(document.getElementById(group.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Animals');
	});
});
