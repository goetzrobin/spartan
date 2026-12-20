import type { ExecutorContext } from '@nx/devkit';
import * as child_process from 'node:child_process';
import * as process from 'node:process';
import * as projectHelpers from '../helpers/projects.helpers';
import executor from './executor';

vi.mock('node:child_process', () => ({
	execFileSync: vi.fn(),
}));

describe('NpmPublish Executor', () => {
	it('should publish from the project dist using the TAG as the dist-tag', async () => {
		const mockRoot = 'libs/my-domain/foo';
		const context = {} as unknown as ExecutorContext;

		vi.spyOn(projectHelpers, 'getRoot').mockReturnValue(mockRoot);

		process.env.TAG = 'next';

		const output = await executor({}, context);

		// Check if execFileSync was called without a shell, passing the tag as an argument
		expect(child_process.execFileSync).toHaveBeenCalledWith('npm', ['publish', '--tag', 'next'], {
			cwd: `./dist/${mockRoot}`,
		});
		expect(output.success).toBe(true);
	});
});
