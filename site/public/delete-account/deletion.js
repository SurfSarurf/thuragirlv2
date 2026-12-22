(() => {
  'use strict';
  const byId = (id) => document.getElementById(id);
  const dialog = document.querySelector('dialog');
  const confirm = byId('confirm'),
    cancel = byId('cancel'),
    notice = byId('notice');
  const impact = byId('impact'),
    verification = byId('verification');
  const t = (th, en) => (document.documentElement.lang === 'th' ? th : en);
  const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
  let session,
    busy = false,
    sending = false;
  function add(parent, tag, value) {
    const el = document.createElement(tag);
    el.textContent = value || '';
    parent.append(el);
    return el;
  }
  function clear() {
    session?.abort();
    impact.replaceChildren();
    verification.replaceChildren();
    notice.textContent = '';
    confirm.disabled = true;
    confirm.onclick = null;
    busy = false;
  }
  async function api(path, method = 'GET', body) {
    const signal = session.signal;
    const response = await fetch('/api/' + path, {
      method,
      signal,
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) {
      if (response.status === 403) {
        const code = (await response.json().catch(() => null))?.error?.code;
        signal.throwIfAborted();
        if (['REAUTH_REQUIRED','MFA_SETUP_REQUIRED'].includes(code)) throw code;
      }
      throw response.status;
    }
    const json = await response.json();
    signal.throwIfAborted();
    return json;
  }
  function failure(code) {
    if (code === 'MFA_SETUP_REQUIRED') return t('ตั้งค่าการยืนยันสองขั้นตอนก่อนตรวจสอบบริษัท','Set up two-step verification before reviewing companies.');
    if (code === 401) return t('กรุณาเข้าสู่ระบบ ThuraGirl แล้วลองอีกครั้ง', 'Sign in to ThuraGirl and try again.');
    if (code === 409) return t('สิทธิ์เปลี่ยนไป โปรดปิดและตรวจสอบใหม่', 'Membership changed. Close and review again.');
    if (code === 403) return t('โปรดตรวจสอบสิทธิ์และยืนยันตัวตนอีกครั้ง', 'Check permissions and verify your identity again.');
    return t('ยังไม่ได้ส่งคำขอลบ ตรวจสอบบัญชีไม่ได้ในขณะนี้', 'No request has been sent. Account checks are unavailable.');
  }
  async function passkey(route) {
    const signal = session.signal;
    const path = 'auth/passkey/' + route;
    const options = await api(path + '/options','POST',{});
    const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(options);
    const credential = await navigator.credentials.get({publicKey,signal});
    signal.throwIfAborted();
    const response = credential.toJSON();
    if (response.response.userHandle == null) delete response.response.userHandle;
    if (response.authenticatorAttachment == null) delete response.authenticatorAttachment;
    return api(path + '/verify','POST',{response});
  }
  function signIn(factor) {
    verification.replaceChildren();
    const field = (title, type, autocomplete) => {
      const input = add(add(verification, 'label', title), 'input');
      input.type = type;
      input.autocomplete = autocomplete;
      return input;
    };
    if (window.PublicKeyCredential?.parseRequestOptionsFromJSON) {
      const key = add(verification,'button',t('เข้าสู่ระบบด้วยพาสคีย์','Sign in with a passkey'));
      key.onclick = async () => {
        const signal = session.signal;
        key.disabled = true;
        try {
          if ((await passkey('login')).status !== 'signed_in') throw 401;
          await load();
        } catch {
          if (!signal.aborted) notice.textContent = failure(401);
        } finally { key.disabled = false; }
      };
    }
    const email = factor ? null : field(t('อีเมล', 'Email'), 'email', 'username');
    const secret = field(
      factor ? t('รหัสยืนยันหรือรหัสสำรอง', 'Authenticator or backup code') : t('รหัสผ่าน', 'Password'),
      'password',
      factor ? 'one-time-code' : 'current-password',
    );
    const button = add(verification, 'button', t('เข้าสู่ระบบ', 'Sign in'));
    button.onclick = async () => {
      const signal = session.signal;
      button.disabled = true;
      try {
        const result = await api(
          factor ? 'auth/2fa/verify' : 'auth/login',
          'POST',
          factor ? { code: secret.value } : { email: email.value.trim(), password: secret.value },
        );
        if (result.status === 'mfa_required') return signIn(true);
        if (result.status !== 'signed_in') throw 401;
        await load();
      } catch {
        if (!signal.aborted) notice.textContent = t('เข้าสู่ระบบไม่สำเร็จ โปรดตรวจสอบข้อมูล', 'Could not sign in. Check your details.');
      } finally {
        secret.value = '';
        button.disabled = false;
      }
    };
  }
  function render(view) {
    if (
      !Array.isArray(view.companies) ||
      typeof view.enabled !== 'boolean' ||
      !['password', 'second_step'].includes(view.proof) ||
      !/^[a-f0-9]{64}$/.test(view.revision) ||
      view.companies.some((c) => !uuid.test(c.id) || typeof c.soleOwner !== 'boolean' || (c.soleOwner && c.role !== 'owner'))
    )
      throw 400;
    const closing = view.companies.filter((c) => c.soleOwner).map((c) => c.id);
    const allowed = view.enabled && view.heldUntil === null;
    const proof = add(
      add(
        verification,
        'label',
        view.proof === 'password'
          ? t('ยืนยันด้วยรหัสผ่าน', 'Confirm with your password')
          : t('รหัสยืนยันหรือรหัสสำรอง', 'Authenticator or backup code'),
      ),
      'input',
    );
    proof.id = 'proof';
    proof.type = 'password';
    proof.autocomplete = view.proof === 'password' ? 'current-password' : 'one-time-code';
    const key = document.createElement('input');
    if (view.proof === 'second_step' && window.PublicKeyCredential?.parseRequestOptionsFromJSON) {
      key.id = 'passkey';
      key.type = 'checkbox';
      const label = add(verification,'label');
      label.append(key, t(' ใช้พาสคีย์แทนรหัส',' Use a passkey instead of a code'));
      key.onchange = () => { proof.value = ''; proof.disabled = key.checked; validate(); };
    }
    const checks = [];
    function validate() {
      confirm.disabled = busy || !allowed || (!key.checked && !proof.value) || checks.some((c) => !c.checked);
    }
    proof.oninput = validate;
    const signal = session.signal;
    async function verified(action) {
      if (busy || (!key.checked && !proof.value)) {
        proof.focus();
        return;
      }
      busy = true;
      checks.forEach(box => { box.disabled = true; });
      validate();
      try {
        const data = key.checked ? passkey('reauth') : api('auth/reauth', 'POST', { [view.proof === 'password' ? 'password' : 'code']: proof.value });
        proof.value = '';
        if ((await data).status !== 'confirmed') throw 403;
        await action();
      } catch (e) {
        if (signal.aborted) return;
        if (sending) {
          clear();
          notice.textContent =
            e === 409
              ? failure(e)
              : t('ยังยืนยันผลไม่ได้ ตรวจสอบบัญชีก่อนลองใหม่', 'Result unconfirmed. Check your account before retrying.');
        } else notice.textContent = failure(e);
      } finally {
        if (!signal.aborted) {
          busy = false;
          checks.forEach(box => { box.disabled = false; });
          validate();
        }
        if (sending) {
          sending = false;
          cancel.disabled = false;
        }
      }
    }
    function transfer(parent, id) {
      const path = 'companies/' + id + '/members';
      const button = add(parent, 'button', t('เลือกเจ้าของร่วม', 'Choose a co-owner'));
      button.dataset.team = '';
      button.onclick = async () => {
        button.disabled = true;
        try {
          const team = await api(path);
          if (!team.you.changesRoles) throw 403;
          const eligible = team.members.filter(m => m.you === false && m.role !== 'owner' && m.email && uuid.test(m.memberId));
          if (!eligible.length) {
            add(parent,'p',t('ต้องมีสมาชิกคนอื่นที่เข้าร่วมแล้วก่อน','Another member must join first.'));
            return;
          }
          const select = add(add(parent,'label',t('สมาชิกที่จะได้รับสิทธิ์เจ้าของ','Member to receive owner rights')),'select');
          select.dataset.member = '';
          add(select,'option',t('เลือกสมาชิก','Choose a member')).value = '';
          for (const member of eligible) add(select,'option',member.email).value = member.memberId;
          const label = add(parent,'label');
          const ack = add(label,'input');
          ack.type = 'checkbox';
          ack.dataset.approve = '';
          label.append(t(' ให้สิทธิ์เจ้าของเต็มรูปแบบทันที แม้จะยกเลิกการลบในภายหลัง',' Grant full owner rights immediately, even if I later cancel deletion.'));
          const promote = add(parent,'button',t('ยืนยันตัวตนและเพิ่มเจ้าของร่วม','Verify and add co-owner'));
          promote.dataset.promote = '';
          promote.disabled = true;
          select.onchange = () => { ack.checked = false; promote.disabled = true; };
          ack.onchange = () => { promote.disabled = !select.value || !ack.checked; };
          promote.onclick = () => {
            const member = select.value;
            if (busy || !allowed || !ack.checked || !uuid.test(member)) return;
            select.disabled = ack.disabled = promote.disabled = true;
            verified(async () => {
              if (!ack.checked || select.value !== member) throw 409;
              cancel.disabled = sending = true;
              const result = await api(path + '/' + member, 'PATCH', { role:'owner' });
              if (result.role !== 'owner' || result.memberId !== member) throw 409;
              await load();
            }).finally(() => {
              if (!signal.aborted) select.disabled = ack.disabled = promote.disabled = false;
            });
          };
        } catch (e) {
          if (!signal.aborted) notice.textContent = failure(e);
          button.disabled = false;
        }
      };
    }
    function archive(parent, id) {
      const path = 'companies/' + id + '/exports';
      const btn = add(parent, 'button', t('ขอสำเนาสมุดบัญชี', 'Request books'));
      btn.dataset.export = id;
      const out = add(parent, 'div');
      function show(file) {
        if (!uuid.test(file.id)) throw 400;
        out.replaceChildren();
        if (file.state === 'ready' && file.parts?.length) {
          if (file.missing) add(out, 'p', t('สำเนานี้ขาดเอกสารบางส่วน', 'Some documents are missing.'));
          for (const part of file.parts) {
            if (!Number.isSafeInteger(part.number) || part.number < 1) throw 400;
            const dl = add(out, 'button', t('สร้างลิงก์ดาวน์โหลดไฟล์ ', 'Get download link ') + part.number);
            dl.dataset.download = part.number;
            let link;
            const download = async () => {
              if (dl.disabled) return;
              dl.disabled = true;
              try {
                const grant = await api(path + '/' + file.id + '/parts/' + part.number + '/download');
                const url = new URL(grant.url);
                if (url.protocol !== 'https:' || url.username || url.password) throw 400;
                link?.remove();
                link = add(out, 'a', t('ดาวน์โหลดสมุดบัญชี ', 'Download books ') + part.number);
                link.href = url.href;
                link.rel = 'noreferrer noopener';
                link.target = '_blank';
                dl.onclick = download;
                dl.textContent = t('สร้างลิงก์ใหม่ ', 'Renew link ') + part.number;
              } catch (e) {
                if (signal.aborted) return;
                if (e === 'REAUTH_REQUIRED') {
                  dl.textContent = t('ยืนยันอีกครั้งเพื่อดาวน์โหลดไฟล์เดิม ', 'Verify again to download this part ') + part.number;
                  dl.onclick = () => verified(download);
                } else notice.textContent = failure(e);
              } finally {
                dl.disabled = false;
              }
            };
            dl.onclick = download;
          }
        } else if (['queued', 'building'].includes(file.state)) {
          const refresh = add(out, 'button', t('กำลังจัดทำสำเนา กดเพื่อตรวจสถานะ', 'Preparing books. Check status'));
          refresh.onclick = async () => {
            try {
              show(await api(path + '/' + file.id));
            } catch {
              if (!signal.aborted) notice.textContent = failure(503);
            }
          };
        } else add(out, 'p', t('สำเนาไม่พร้อม กรุณาขอใหม่', 'Archive unavailable. Request another copy.'));
      }
      btn.onclick = () => verified(async () => show(await api(path, 'POST')));
    }
    for (const company of view.companies) {
      const row = add(impact, 'article');
      add(row, 'h3', company.name || company.id);
      if (!company.soleOwner) {
        add(row, 'p', t('คุณออกจากบริษัทนี้ สมาชิกคนอื่นและแผนยังคงเดิม', 'Only your access ends. The company and plan continue.'));
        continue;
      }
      add(
        row,
        'p',
        t(
          'หากต้องการให้บริษัทอยู่ต่อ เพิ่มเจ้าของร่วมแล้วตรวจสอบใหม่ หรือดาวน์โหลดสมุดบัญชีก่อนปิด',
          'To keep this company open, add a co-owner and review again. Otherwise download your books before closure.',
        ),
      );
      if (view.heldUntil === null) {
        if (allowed) transfer(row, company.id);
        archive(row, company.id);
      }
      const label = add(row, 'label'),
        box = add(label, 'input');
      box.type = 'checkbox';
      box.onchange = validate;
      checks.push(box);
      label.append(
        t(' ปิดบริษัทนี้พร้อมยกเลิกแผน สมาชิกทุกคนจะเสียสิทธิ์เข้าถึง', ' Close this company and cancel its plan. Everyone loses access.'),
      );
    }
    if (view.heldUntil !== null) {
      verification.replaceChildren();
      notice.textContent =
        t('ระงับการลบ 72 ชั่วโมงหลังรีเซ็ต ถึง ', 'Deletion on hold for 72 hours after reset until ') +
        new Date(view.heldUntil).toLocaleString();
    } else {
      if (!allowed && !closing.length) verification.replaceChildren();
      notice.textContent = allowed
        ? t('เมื่อลบแล้วจะกู้คืนไม่ได้', 'Deletion cannot be undone.')
        : t('ยังไม่ได้ส่งคำขอ ระบบยังไม่เปิดให้ลบ', 'No request has been sent. Deletion is not enabled.');
    }
    confirm.onclick = () => {
      validate();
      if (!confirm.disabled)
        verified(async () => {
          sending = true;
          cancel.disabled = true;
          const result = await api('me', 'DELETE', { revision: view.revision, confirm: true, closeCompanies: closing });
          if (result.status !== 'deleted') throw 503;
          clear();
          notice.textContent = t('ลบบัญชีแล้ว', 'Account deleted');
        });
    };
  }
  async function load() {
    clear();
    session = new AbortController();
    const signal = session.signal;
    notice.textContent = t('กำลังตรวจสอบบัญชี…', 'Checking account…');
    try {
      render(await api('me/deletion'));
    } catch (e) {
      if (signal.aborted) return;
      notice.textContent = failure(e);
      if (e === 401 && location.protocol === 'https:') signIn(false);
    }
  }
  const review = byId('review');
  review.onclick = () => {
    dialog.showModal();
    load();
  };
  review.disabled = false;
  cancel.onclick = () => dialog.close();
  dialog.oncancel = (e) => {
    if (sending) e.preventDefault();
  };
  dialog.onclose = clear;
  window.addEventListener('pagehide', () => {
    clear();
    dialog.close();
  });
})();
