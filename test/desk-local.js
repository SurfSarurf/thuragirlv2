import {start} from './queue.js';

if (location.origin === 'http://127.0.0.1:4173') {
  async function read(path, actor, signal) {
    const response = await fetch('http://127.0.0.1:4174/api/' + path, {
      headers: {'X-Desk-Actor': actor}, signal, credentials: 'omit', cache: 'no-store', redirect: 'error'
    });
    if (!response.ok) {
      const {error} = await response.json().catch(()=>({}));
      if (response.status === 409 && error?.code === 'DESK_STALE') throw Error('stale');
      if (response.status === 401 || error?.code === 'REAUTH_REQUIRED') throw Error('reauth');
      throw Error([403,404].includes(response.status) ? 'denied' : 'failed');
    }
    return response.json();
  }

  // Only the lead may read fixture metadata. Retain only month choices for subsequent role switches.
  let periods = [];
  start(read, async (actor, signal) => {
    if (actor === 'lead') {
      const fixture = await read('local/fixture', actor, signal);
      if (!signal.aborted) {
        const months = Object.values(fixture.reviewMonths ?? {});
        periods = [fixture,...fixture.additional,...months].map(({companyId,period}) => ({companyId,period}));
      }
    }
    return periods;
  });
}
