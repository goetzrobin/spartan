import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnInputOtpImports } from '../index';
import { pasteText } from './testing/brn-input-otp-testing.test';

@Component({
	selector: 'brn-test-repeated-otp',
	imports: [BrnInputOtpImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-input-otp
			length="3"
			[value]="value()"
			(valueChange)="changed($event)"
			(valueComplete)="completed.push($event)"
		>
			@for (slot of slots; track slot) {
				<input brnInputOtpInput />
			}
		</brn-input-otp>
	`,
})
class RepeatedOtp {
	public readonly slots = [0, 1, 2];
	public readonly value = signal('');
	public readonly changes: string[] = [];
	public readonly completed: string[] = [];

	protected changed(value: string): void {
		this.changes.push(value);
		this.value.set(value);
	}
}

describe('BrnInputOtp with a change repeated before a render', () => {
	it('emits the change once and completes once', async () => {
		const fixture = TestBed.createComponent(RepeatedOtp);
		await fixture.whenStable();
		const slot = (fixture.nativeElement as HTMLElement).querySelector('input');
		if (slot === null) throw new Error('no slot');
		pasteText(slot, '123');
		pasteText(slot, '123');
		await fixture.whenStable();
		expect(fixture.componentInstance.changes).toEqual(['123']);
		expect(fixture.componentInstance.completed).toEqual(['123']);
	});
});
