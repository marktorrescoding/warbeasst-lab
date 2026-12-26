import { postgres } from './postgres.ts';
import { lock } from './gate.ts';
import { nameFrom } from './said.ts';

// For a player who has forgotten their password: Nick gives them a new one. How to run it is in DEPLOY.md.
const [, , name, password = ''] = process.argv;
const { DATABASE_URL: address = '' } = process.env;
if (address === '' || nameFrom(name) === null || password.length < 4) throw new Error("use it like this: DATABASE_URL='...' node server/password.ts mark newpassword");
const store = await postgres(address);
const isDone = await store.relock(nameFrom(name) ?? '', await lock(password));
console.log(isDone ? `${name ?? ''} has a new password` : `nobody here is called ${name ?? ''}`);
process.exit(0);
