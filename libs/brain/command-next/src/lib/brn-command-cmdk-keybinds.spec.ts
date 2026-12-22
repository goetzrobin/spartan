import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCommandImports } from '../index';
import { press, selected, settle } from './brn-command-testing.test';

@Component({
	selector: 'brn-keybind-host',
	imports: [BrnCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCommand [vimBindings]="vim()">
			<input brnCommandInput />
			<div brnCommandList>
				<div brnCommandEmpty>No results.</div>
				<div brnCommandItem value="disabled" disabled>Disabled</div>
				<div brnCommandItem value="first">First</div>
				<div brnCommandGroup>
					<div brnCommandGroupLabel>Letters</div>
					<div brnCommandItem>A</div>
					<div brnCommandItem>B</div>
					<div brnCommandItem>Z</div>
				</div>
				<div brnCommandGroup>
					<div brnCommandGroupLabel>Fruits</div>
					<div brnCommandItem>Apple</div>
					<div brnCommandItem>Banana</div>
					<div brnCommandItem>Orange</div>
					<div brnCommandItem disabled>Dragon Fruit</div>
					<div brnCommandItem>Pear</div>
				</div>
				<div brnCommandItem value="last">Last</div>
				<div brnCommandItem value="disabled-3" disabled>Disabled 3</div>
			</div>
		</div>
	`,
})
class KeybindHost {
	public readonly vim = input(true);
}

async function render(vim = true) {
	const fixture = TestBed.createComponent(KeybindHost);
	fixture.componentRef.setInput('vim', vim);
	await settle(fixture);
	return fixture;
}

function value(): string | null {
	return selected()?.getAttribute('data-value') ?? null;
}

async function steps(vim: boolean, sequence: readonly (readonly [string, string])[]): Promise<void> {
	const fixture = await render(vim);
	expect(value()).toBe('first');
	for (const [keys, expected] of sequence) {
		await press(fixture, keys);
		expect(value(), keys).toBe(expected);
	}
}

describe('command: arrow keybinds', () => {
	it('moves the highlight with ArrowUp and ArrowDown [cmdk-23, cmd-5]', async () => {
		await steps(true, [
			['{ArrowDown}', 'A'],
			['{ArrowUp}', 'first'],
		]);
	});

	it('goes to the last and first item with Meta+ArrowDown and Meta+ArrowUp [cmdk-24]', async () => {
		await steps(true, [
			['{Meta>}{ArrowDown}{/Meta}', 'last'],
			['{Meta>}{ArrowUp}{/Meta}', 'first'],
		]);
	});

	it('jumps to the next and previous group with Alt+ArrowDown and Alt+ArrowUp [cmdk-25]', async () => {
		await steps(true, [
			['{Alt>}{ArrowDown}{/Alt}', 'A'],
			['{Alt>}{ArrowDown}{/Alt}', 'Apple'],
			['{Alt>}{ArrowUp}{/Alt}', 'A'],
			['{Alt>}{ArrowUp}{/Alt}', 'first'],
		]);
	});
});

describe('command: vim jk keybinds', () => {
	it('moves the highlight with Control+J and Control+K [cmdk-26]', async () => {
		await steps(true, [
			['{Control>}j{/Control}', 'A'],
			['{Control>}k{/Control}', 'first'],
		]);
	});

	it('goes to the last and first item with Meta+Control+J and Meta+Control+K [cmdk-27]', async () => {
		await steps(true, [
			['{Meta>}{Control>}j{/Control}{/Meta}', 'last'],
			['{Meta>}{Control>}k{/Control}{/Meta}', 'first'],
		]);
	});

	it('jumps groups with Alt+Control+J and Alt+Control+K [cmdk-28]', async () => {
		await steps(true, [
			['{Alt>}{Control>}j{/Control}{/Alt}', 'A'],
			['{Alt>}{Control>}j{/Control}{/Alt}', 'Apple'],
			['{Alt>}{Control>}k{/Control}{/Alt}', 'A'],
			['{Alt>}{Control>}k{/Control}{/Alt}', 'first'],
		]);
	});
});

describe('command: vim np keybinds', () => {
	it('moves the highlight with Control+N and Control+P [cmdk-29]', async () => {
		await steps(true, [
			['{Control>}n{/Control}', 'A'],
			['{Control>}p{/Control}', 'first'],
		]);
	});

	it('goes to the last and first item with Meta+Control+N and Meta+Control+P [cmdk-30]', async () => {
		await steps(true, [
			['{Meta>}{Control>}n{/Control}{/Meta}', 'last'],
			['{Meta>}{Control>}p{/Control}{/Meta}', 'first'],
		]);
	});

	it('jumps groups with Alt+Control+N and Alt+Control+P [cmdk-31]', async () => {
		await steps(true, [
			['{Alt>}{Control>}n{/Control}{/Alt}', 'A'],
			['{Alt>}{Control>}n{/Control}{/Alt}', 'Apple'],
			['{Alt>}{Control>}p{/Control}{/Alt}', 'A'],
			['{Alt>}{Control>}p{/Control}{/Alt}', 'first'],
		]);
	});
});

describe('command: no-vim keybinds', () => {
	it('does nothing on Control+J and Control+K [cmdk-32]', async () => {
		await steps(false, [
			['{Control>}j{/Control}', 'first'],
			['{Control>}k{/Control}', 'first'],
		]);
	});

	it('does nothing on Control+N and Control+P [cmdk-33]', async () => {
		await steps(false, [
			['{Control>}n{/Control}', 'first'],
			['{Control>}p{/Control}', 'first'],
		]);
	});
});

describe('command: own keys', () => {
	it('wraps the arrows by default and leaves Home and End to the text of the input [cmd-6]', async () => {
		await steps(true, [
			['{ArrowUp}', 'last'],
			['{ArrowDown}', 'first'],
			['{End}', 'first'],
			['{Home}', 'first'],
		]);
	});
});
