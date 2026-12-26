import fs from 'node:fs';
import { execSync } from 'node:child_process';

/**
 * Contributor Check-in Helper
 * Allows an authenticated team member (e.g. AdamZuhruf or HkangYochanan)
 * to record their own verified Git commit on their machine so GitHub lists
 * them in the repository Contributors panel without spoofing authorship.
 *
 * Usage:
 *   node scripts/contributor-checkin.mjs <github-username>
 */

const username = process.argv[2];
if (!username) {
  console.error('Usage: node scripts/contributor-checkin.mjs <github-username>');
  process.exit(1);
}

const filePath = 'contributors.json';
const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
const entry = data.contributors.find((c) => c.github.toLowerCase() === username.toLowerCase());

if (!entry) {
  data.contributors.push({
    github: username,
    profileUrl: `https://github.com/${username}`,
    role: 'Contributor',
    status: 'committed',
    checkedInAt: new Date().toISOString(),
  });
} else {
  entry.status = 'committed';
  entry.checkedInAt = new Date().toISOString();
}

fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');

const currentGitUser = execSync('git config user.name', { encoding: 'utf8' }).trim();
const currentGitEmail = execSync('git config user.email', { encoding: 'utf8' }).trim();
console.log(`Updated ${filePath} for @${username}.`);
console.log(`Active local Git identity: ${currentGitUser} <${currentGitEmail}>`);
console.log('Next step (run with your own authenticated GitHub account):');
console.log(`  git add contributors.json && git commit -m "chore(contributors): check-in @${username}" && git push origin main`);
