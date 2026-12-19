import { fireEvent, screen } from '@testing-library/angular';
import { renderOtp } from './testing/brn-input-otp-testing.test';

function releaseSignals(calls: readonly Parameters<Document['addEventListener']>[]): AbortSignal[] {
	return calls.flatMap(([type, , options]) =>
		(type === 'pointerup' || type === 'pointercancel') && typeof options === 'object' && options.signal !== undefined
			? [options.signal]
			: [],
	);
}

describe('BrnInputOtp teardown', () => {
	afterEach(() => vi.restoreAllMocks());

	it('removes its document release listeners when destroyed during a press', async () => {
		const added = vi.spyOn(document, 'addEventListener');
		const { fixture } = await renderOtp();
		fireEvent.pointerDown(screen.getByTestId('root'));
		const signals = releaseSignals(added.mock.calls);
		expect(signals).toHaveLength(2);
		expect(signals.some((signal) => signal.aborted)).toBe(false);
		fixture.destroy();
		expect(signals.every((signal) => signal.aborted)).toBe(true);
	});
});
