import {
	ChangeDetectionStrategy,
	Component,
	inject,
	PendingTasks,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnCalendarImports } from '../index';

const LOADING = 30;

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCalendarRoot #root="brnCalendarRoot" [today]="today" [month]="month()">
			@for (month of root.months(); track $index) {
				<div [brnCalendarMonth]="month" animate>
					<h2 brnCalendarMotionPart="caption">{{ month.getFullYear() }}-{{ month.getMonth() + 1 }}</h2>
				</div>
			}
		</div>
	`,
})
class LoadedMonthApp {
	public readonly today = new Date(2025, 7, 15);
	public readonly month = signal(new Date(2025, 7, 1));
	protected readonly _loaded = inject(PendingTasks).run(async () => {
		await new Promise<void>((resolve) => setTimeout(resolve, LOADING));
		this.month.set(new Date(2025, 9, 1));
	});
}

describe('BrnCalendarMonth on the server', () => {
	it('writes only the new month when the month changes after the first render', async () => {
		const providers = [provideServerRendering(), provideZonelessChangeDetection()];
		const html = await renderApplication((context) => bootstrapApplication(LoadedMonthApp, { providers }, context), {
			document: '<html><head></head><body><brn-test-server-app></brn-test-server-app></body></html>',
			url: '/',
		});
		expect(html.match(/2025-\d+/g)).toEqual(['2025-10']);
		expect(html).toContain('data-animated-month');
		expect(html).not.toContain('data-motion');
	});
});
