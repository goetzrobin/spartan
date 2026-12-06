import { RULE_NAME, rule } from '../overlay-no-default-case';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'switch (state.kind) { case "open": { break; } case "closed": { break; } }',
		'switch (event.type) { case "escape-key": case "scroll": { return 1; } }',
		'switch (key) { case "Enter": { return 1; } default: { return 0; } }',
		'switch (event.key) { default: { return 0; } }',
		{ code: 'switch (kind) { default: { return 0; } }', options: [{ discriminants: ['tag'] }] },
	],
	invalid: [
		{
			code: 'switch (state.kind) { case "open": { break; } default: { break; } }',
			errors: [{ messageId: 'defaultCase', data: { name: 'kind' } }],
		},
		{
			code: 'switch (event.type) { default: { return unchanged(state); } }',
			errors: [{ messageId: 'defaultCase', data: { name: 'type' } }],
		},
		{ code: 'switch (event["type"]) { default: { return 0; } }', errors: [{ messageId: 'defaultCase' }] },
		{ code: 'switch (step.state.kind) { default: { return 0; } }', errors: [{ messageId: 'defaultCase' }] },
		{
			code: 'const { kind } = state; switch (kind) { default: { return 0; } }',
			errors: [{ messageId: 'defaultCase' }],
		},
		{ code: 'switch (owner?.kind) { default: { return 0; } }', errors: [{ messageId: 'defaultCase' }] },
		{
			code: 'switch (command.tag) { default: { return 0; } }',
			options: [{ discriminants: ['tag'] }],
			errors: [{ messageId: 'defaultCase' }],
		},
	],
});
