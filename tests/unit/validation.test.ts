import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registration,login} from '../../src/lib/auth-validation';
const input={name:'Test Learner',email:'TEST@example.com',password:'ExamplePassword123!'};
test('registration normalizes email',()=>assert.equal(registration.parse(input).email,'test@example.com'));
test('registration rejects privilege escalation',()=>assert.equal(registration.safeParse({...input,role:'PLATFORM_ADMIN'}).success,false));
test('bcrypt byte limit enforced',()=>assert.equal(registration.safeParse({...input,password:'é'.repeat(40)}).success,false));
test('login rejects unknown fields',()=>assert.equal(login.safeParse({email:input.email,password:input.password,userId:'other'}).success,false));
