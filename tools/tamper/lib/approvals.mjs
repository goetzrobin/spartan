import { APPROVALS, finding, normalize } from './findings.mjs';

/** Trailers and identities of commits written by an AI agent. */
const AGENT_TRAILERS = [
	/^co-authored-by:.*\b(?:claude|anthropic|copilot|openai|chatgpt|codex|cursor|gemini|devin)\b/im,
	/^claude-session:/im,
	/noreply@anthropic\.com/i,
	/generated with \[?claude code/i,
];
const AGENT_EMAIL = /@anthropic\.com$|\bclaude\b/i;
const AGENT_NAME = /^(?:claude|copilot|devin|codex)\b/i;
/** GitHub commits a change made in its web interface with this committer; the author still has to be an owner. */
const WEB_FLOW = 'noreply@github.com';

export function readApprovals(text) {
	try {
		const parsed = JSON.parse(text ?? '');
		return {
			owners: Array.isArray(parsed.owners) ? parsed.owners.map((owner) => String(owner).toLowerCase()) : [],
			approvals: Array.isArray(parsed.approvals) ? parsed.approvals : [],
		};
	} catch {
		return { owners: [], approvals: [] };
	}
}

/** Why a commit may not change the approvals; empty when it may. */
export function commitProblems(commit, owners) {
	const problems = [];
	const short = commit.sha.slice(0, 10);
	if (AGENT_TRAILERS.some((pattern) => pattern.test(commit.body)))
		problems.push(`${short} carries an AI agent trailer`);
	for (const [role, name, email] of [
		['author', commit.authorName, commit.authorEmail],
		['committer', commit.committerName, commit.committerEmail],
	]) {
		const address = email.toLowerCase();
		if (AGENT_EMAIL.test(address) || AGENT_NAME.test(name))
			problems.push(`${short} ${role} ${name} <${email}> is an AI agent`);
		else if (!owners.includes(address) && !(role === 'committer' && address === WEB_FLOW)) {
			problems.push(`${short} ${role} <${email}> is not in owners`);
		}
	}
	return problems;
}

/**
 * Decides whether a change to the approvals file counts. Owners are read from the base, so a change
 * cannot add its own author. Every commit in the range that touched the file must be made by an owner
 * (author and committer) and carry no AI agent trailer. When the change does not count, the base's
 * approvals stay in force and the change itself is a finding.
 */
export function approvalStatus({ baseText, headText, commits, extraOwners = [] }) {
	const base = readApprovals(baseText);
	const head = readApprovals(headText);
	const owners = [...base.owners, ...extraOwners.map((owner) => owner.toLowerCase())];
	const changed = JSON.stringify(base) !== JSON.stringify(head);
	if (!changed) return { accepted: true, approvals: head.approvals, findings: [] };
	const problems = commits.flatMap((commit) => commitProblems(commit, owners));
	if (commits.length === 0) problems.push('no commit in the range changed it (compared with a merged base)');
	if (owners.length === 0)
		problems.push('no owners are configured (owners in the base approvals.json, or TAMPER_OWNERS)');
	if (problems.length === 0) return { accepted: true, approvals: head.approvals, findings: [] };
	const text = `approvals changed by a commit that is not an owner's: ${[...new Set(problems)].join('; ')}`;
	const result = finding(
		'approval-change',
		APPROVALS,
		0,
		text,
		'approvals',
		`approvals ${commits.map((c) => c.sha.slice(0, 10)).join(',')}`,
	);
	return { accepted: false, approvals: base.approvals, findings: [result] };
}

const complete = (approval) =>
	['kind', 'file', 'fingerprint', 'reason', 'approvedBy'].every(
		(key) => typeof approval[key] === 'string' && approval[key].trim() !== '',
	);

export const matches = (approval, item) =>
	complete(approval) &&
	approval.kind === item.kind &&
	approval.file === item.file &&
	normalize(approval.fingerprint) === item.fingerprint;

/** Splits findings into those an approval names and those still open. `approval-change` is never approved. */
export function applyApprovals(findings, approvals) {
	const open = [];
	const approved = [];
	for (const item of findings) {
		const approval = item.kind === 'approval-change' ? undefined : approvals.find((entry) => matches(entry, item));
		if (approval) approved.push({ ...item, approval });
		else open.push(item);
	}
	return { open, approved };
}

/** The entry to add to approvals.json for a finding, with the two fields only its owner fills in. */
export const approvalEntry = (item) => ({
	kind: item.kind,
	file: item.file,
	fingerprint: item.fingerprint,
	reason: '<why this is right>',
	approvedBy: '<your GitHub handle>',
});
