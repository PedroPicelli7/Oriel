import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate, composeMessage } from '../../js/form.js';

const ok = { nome: 'Ana Souza', tel: '19 99999-0000', email: '', assunto: 'Sucessão', msg: 'Inventário do meu pai.', lgpd: true };

test('valid fields pass', () => { assert.equal(validate(ok).ok, true); });
test('empty name is an error', () => {
  const r = validate({ ...ok, nome: ' ' }); assert.equal(r.ok, false); assert.ok(r.errors.nome);
});
test('needs phone or e-mail', () => {
  const r = validate({ ...ok, tel: '', email: '' }); assert.ok(r.errors.tel);
  assert.equal(validate({ ...ok, tel: '', email: 'ana@exemplo.com' }).ok, true);
});
test('bad e-mail is an error', () => { assert.ok(validate({ ...ok, email: 'ana@' }).errors.email); });
test('LGPD consent required', () => { assert.ok(validate({ ...ok, lgpd: false }).errors.lgpd); });
test('message carries name and subject', () => {
  const m = composeMessage(ok); assert.match(m, /Ana Souza/); assert.match(m, /Sucessão/);
});
