import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnHoverCardImports } from '../index';
import { get, settle } from './brn-hover-card-test-helpers';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div brnHoverCard [open]="true" align="start" sideCollision="none" alignCollision="none">
				<a
					brnHoverCardTrigger
					href="#a"
					data-testid="trigger"
					style="position: fixed; top: 20px; left: 300px; width: 200px; height: 30px"
				>
					Link
				</a>
				<div brnHoverCardContent *brnHoverCardPortal style="width: 100px; height: 50px" data-testid="content">
					Content
				</div>
			</div>
		</div>
	`,
})
class Host {
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
}

async function edges(fixture: ComponentFixture<Host>, edge: 'left' | 'right'): Promise<void> {
	await vi.waitFor(
		async () => {
			await settle(fixture);
			const trigger = get('trigger').getBoundingClientRect();
			const content = get('content').getBoundingClientRect();
			expect(Math.round(content[edge])).toBe(Math.round(trigger[edge]));
		},
		{ timeout: 2000, interval: 20 },
	);
}

describe('BrnHoverCard text direction', () => {
	it('places the open card again when the text direction changes [old-hc-3]', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture, 20);
		await edges(fixture, 'left');
		fixture.componentInstance.dir.set('rtl');
		await edges(fixture, 'right');
		fixture.componentInstance.dir.set('ltr');
		await edges(fixture, 'left');
		fixture.destroy();
	});
});
