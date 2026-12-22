/** What a run says that raised brain to 2.0: its checks saw a 1.x workspace, so the 2.0 ones were skipped. */
export function upgradeMessage(angularCli: boolean): string {
	const command = `${angularCli ? 'ng generate' : 'nx g'} @spartan-ng/cli:healthcheck`;
	return (
		'This run raised @spartan-ng/brain to 2.0, and the migration of your code to 2.0 did not run. The health check ' +
		`looked at your code while the workspace was on 1.x. Fix: run \`${command}\` again.`
	);
}
