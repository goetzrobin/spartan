import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnInputOtpImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnInputOtpImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-input-otp
			id="verification-code"
			data-testid="root"
			length="6"
			name="otp"
			required
			validationType="alphanumeric"
		>
			@for (slot of _slots; track slot) {
				<input brnInputOtpInput />
			}
		</brn-input-otp>
		<brn-input-otp id="numeric-code" length="6" name="pin" required>
			@for (slot of _slots; track slot) {
				<input brnInputOtpInput />
			}
		</brn-input-otp>
	`,
})
class ServerApp {
	protected readonly _slots = [0, 1, 2, 3, 4, 5];
}

function renderOnServer(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				ServerApp,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection()] },
				context,
			),
		{ document: '<html><head></head><body><brn-test-server-app></brn-test-server-app></body></html>', url: '/' },
	);
}

function inputsOf(html: string, root: string): string[] {
	const start = html.indexOf(`id="${root}"`);
	const section = html.slice(html.lastIndexOf('<brn-input-otp', start), html.indexOf('</brn-input-otp>', start));
	return [...section.matchAll(/<input[^>]*brninputotpinput[^>]*>/g)].map((match) => match[0]);
}

describe('BrnInputOtp on the server', () => {
	it('renders the hidden validation input with an alphanumeric pattern during SSR [otp-65]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();
		expect(html).toMatch(/<input[^>]*name="otp"[^>]*>/);
		expect(html.match(/<input[^>]*name="otp"[^>]*>/)?.[0]).toContain('pattern="[a-zA-Z0-9]{6}"');
	});

	it('renders visible inputs with unique IDs [otp-136]', async () => {
		const html = await renderOnServer();
		const ids = inputsOf(html, 'verification-code').map((input) => input.match(/ id="([^"]+)"/)?.[1]);
		expect(ids).toEqual([
			'verification-code',
			'verification-code-2',
			'verification-code-3',
			'verification-code-4',
			'verification-code-5',
			'verification-code-6',
		]);
	});

	it('renders a hidden validation input with the provided length [otp-137]', async () => {
		const html = await renderOnServer();
		const hidden = html.match(/<input[^>]*name="pin"[^>]*>/)?.[0] ?? '';
		expect(hidden).toContain('minlength="6"');
		expect(hidden).toContain('maxlength="6"');
		expect(hidden).toContain('pattern="\\d{6}"');
	});
});
