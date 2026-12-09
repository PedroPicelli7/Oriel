// Contact form: validation + composing the message (demo site, no server).
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validate(f) {
  const errors = {};
  if (!f.nome?.trim()) errors.nome = 'Escreva o seu nome.';
  const tel = (f.tel || '').replace(/\D/g, '');
  const email = (f.email || '').trim();
  if (!tel && !email) errors.tel = 'Deixe um telefone ou um e-mail para retornarmos.';
  if (tel && tel.length < 10) errors.tel = 'Confira o telefone, com DDD.';
  if (email && !EMAIL.test(email)) errors.email = 'Confira o e-mail.';
  if (!f.lgpd) errors.lgpd = 'Marque a autorização para podermos responder.';
  return { ok: Object.keys(errors).length === 0, errors };
}

export function composeMessage(f) {
  return [
    `Olá, sou ${f.nome.trim()}.`,
    `Assunto: ${f.assunto || 'Ainda não sei'}`,
    f.msg?.trim() ? `\n${f.msg.trim()}\n` : '',
    `Contato: ${[f.tel, f.email].filter(Boolean).join(' / ')}`,
  ].filter(Boolean).join('\n');
}

export function bindForm(form) {
  const err = form.querySelector('#form-error');
  const sent = form.querySelector('#sent');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const f = { nome: d.get('nome'), tel: d.get('tel'), email: d.get('email'), assunto: d.get('assunto'), msg: d.get('msg'), lgpd: d.get('lgpd') === 'on' };
    const r = validate(f);
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (!r.ok) {
      const map = { nome: 'f-nome', tel: 'f-tel', email: 'f-email', lgpd: 'f-lgpd' };
      Object.keys(r.errors).forEach((k) => form.querySelector('#' + map[k])?.setAttribute('aria-invalid', 'true'));
      sent.hidden = true;
      err.textContent = '';
      err.hidden = false;
      requestAnimationFrame(() => { err.textContent = Object.values(r.errors).join(' '); });
      form.querySelector('#' + map[Object.keys(r.errors)[0]])?.focus();
      return;
    }
    err.hidden = true;
    const msg = composeMessage(f);
    form.querySelector('#sent-msg').textContent = msg;
    form.querySelector('#sent-mail').href = 'mailto:contato@oriel.adv.br?subject=' + encodeURIComponent('Pedido de conversa: ' + f.assunto) + '&body=' + encodeURIComponent(msg);
    form.querySelector('#sent-wa').href = 'https://wa.me/551900000000?text=' + encodeURIComponent(msg);
    sent.hidden = false;
    sent.focus();
  });
}
