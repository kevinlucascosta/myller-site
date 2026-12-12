import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { getPrisma } from '../database/prisma.js';
import { hashPassword, isValidEmail, normalizeEmail, validatePasswordStrength } from '../shared/security/password.js';

async function promptHidden(question: string): Promise<string> {
  // Minimal hidden input: disable echo while typing.
  const rl = createInterface({ input, output });
  const anyRl = rl as unknown as { _writeToOutput?: (s: string) => void; stdoutMuted?: boolean; output?: NodeJS.WriteStream };
  const original = anyRl._writeToOutput;
  anyRl.stdoutMuted = true;
  anyRl._writeToOutput = function writeToOutput(stringToWrite: string) {
    if (anyRl.stdoutMuted) {
      if (stringToWrite.includes('\n') || stringToWrite.includes('\r') || stringToWrite === question) {
        output.write(stringToWrite);
      }
      return;
    }
    output.write(stringToWrite);
  };
  try {
    const answer = await rl.question(question);
    output.write('\n');
    return answer;
  } finally {
    anyRl.stdoutMuted = false;
    if (original) anyRl._writeToOutput = original;
    rl.close();
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is required. Configure the database before creating an admin user.');
    process.exit(1);
  }

  const rl = createInterface({ input, output });
  try {
    const name = (await rl.question('Admin name: ')).trim();
    const emailRaw = (await rl.question('Admin email: ')).trim();
    rl.close();

    const email = normalizeEmail(emailRaw);
    if (!name || name.length < 2) throw new Error('Name is required.');
    if (!isValidEmail(email)) throw new Error('A valid email is required.');

    const password = await promptHidden('Admin password (hidden): ');
    const confirm = await promptHidden('Confirm password (hidden): ');
    if (password !== confirm) throw new Error('Passwords do not match.');
    const strengthError = validatePasswordStrength(password);
    if (strengthError) throw new Error(strengthError);

    const prisma = getPrisma();
    const existing = await prisma.adminUser.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      throw new Error('An admin with this email already exists.');
    }

    const passwordHash = hashPassword(password);
    const admin = await prisma.adminUser.create({
      data: { name, email, passwordHash, role: 'ADMIN', isActive: true },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    console.log('Admin user created successfully:');
    console.log(JSON.stringify({ id: admin.id, name: admin.name, email: admin.email, role: admin.role, createdAt: admin.createdAt }, null, 2));
    console.log('IMPORTANT: Store credentials securely. This script does not print the password.');
  } finally {
    // ensure readline closed in error paths
  }
}

main().catch((err) => {
  const message = err instanceof Error ? err.message : 'Failed to create admin user.';
  console.error(`Error: ${message}`);
  process.exit(1);
});
