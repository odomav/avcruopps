(() => {
  'use strict';
  const cfg = window.OPPORTUNITY_SITE;
  if (!cfg || !['subcontractor', 'freelancer'].includes(cfg.kind)) return;
  const $ = id => document.getElementById(id);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const date = value => value ? new Intl.DateTimeFormat('en-US', {timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date(value)) : 'To be announced';
  const shortDate = value => value ? new Intl.DateTimeFormat('en-US', {timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'}).format(new Date(value)) : 'To be announced';
  const safeUrl = value => { try {const url = new URL(value); return url.protocol === 'https:' ? url.href : '#'} catch {return '#'} };
  const portal = 'https://odomav-admin.onrender.com/';
  const join = `${portal}?join=${encodeURIComponent(cfg.kind)}`;
  const signIn = `${portal}?workspace=${encodeURIComponent(cfg.kind)}`;
  const isBiz = cfg.kind === 'subcontractor';
  // Keep older public links useful while all account actions live in the OAV portal.
  const oldPath = location.pathname.replace(/\/+$/, '') || '/';
  if (['/apply', '/apply.html'].includes(oldPath)) { location.replace(join); return; }
  if (['/sign-in', '/sign-in.html', '/my-bids', '/my-bids.html', '/bid.html', '/auth/handoff.html', '/staff', '/assignments', '/assignment'].includes(oldPath) || oldPath.startsWith('/oav/')) { location.replace(signIn); return; }
  if (oldPath === '/opportunities' || oldPath === '/opportunities.html') history.replaceState(null, '', '/#opportunities');
  const oldNotice = oldPath.match(/^\/notices\/([^/]+)(?:\/bid)?$/);
  if (isBiz && oldNotice) history.replaceState(null, '', `/?sol=${encodeURIComponent(decodeURIComponent(oldNotice[1]))}#opportunities`);
  let records = [];
  let filtered = [];

  $('site-name').textContent = cfg.siteName;
  document.querySelector('.header-signin').href = signIn;
  $('hero-lead').textContent = cfg.heroLead;
  $('hero-join').textContent = cfg.joinLabel;
  $('hero-join').href = join;
  $('hero-note').innerHTML = `Already ${isBiz ? 'a subcontractor' : 'a crew member or freelancer'}? <a href="${signIn}">Sign in to your ${isBiz ? 'subcontractor' : 'freelancer'} workspace</a>.`;
  $('quick-explore').textContent = cfg.exploreCopy;
  $('quick-join').textContent = cfg.joinCopy;
  $('quick-connect').textContent = cfg.connectCopy;
  $('opportunities-intro').textContent = cfg.listIntro;
  $('process-intro').textContent = cfg.processIntro;
  $('process-join').textContent = cfg.joinLabel;
  $('process-join').href = join;
  $('cta-copy').textContent = cfg.ctaCopy;
  $('cta-join').textContent = cfg.joinLabel;
  $('cta-join').href = join;
  $('cta-signin').textContent = isBiz ? 'Already a subcontractor? Sign in' : 'Already crew? Sign in';
  $('cta-signin').href = signIn;
  document.querySelector('.footer-links a:last-child').href = signIn;
  $('footer-copy').textContent = cfg.footerCopy;
  $('steps').innerHTML = cfg.steps.map((step, index) => `<li><b>${index + 1}</b><div><h3>${escape(step.title)}</h3><p>${escape(step.copy)}</p></div></li>`).join('');
  document.title = `${cfg.siteName} | Odom Audio Visual`;

  async function read(table, params) {
    const url = new URL(`${cfg.supabaseUrl}/rest/v1/${table}`);
    Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    const response = await fetch(url, {cache:'no-store',headers:{apikey:cfg.publishableKey,Authorization:`Bearer ${cfg.publishableKey}`}});
    if (!response.ok) throw new Error(`Data request failed (${response.status})`);
    return response.json();
  }
  function status(row) {
    if (!isBiz) return 'Open';
    return ({published:'Open',closed:'Closed',awarded:'Awarded'})[row.website_status] || 'Open';
  }
  function locationOf(row) {return (isBiz ? row.location : row.general_location) || 'Location to be announced'}
  function titleOf(row) {return isBiz ? row.title : `${row.role_name || 'Crew role'} · ${row.title || 'Odom AV project'}`}
  function summaryOf(row) {return (isBiz ? row.summary : row.assignment_description) || 'Odom AV will share more details with approved members.'}
  function deadlineOf(row) {return row.response_deadline ? `Respond by ${shortDate(row.response_deadline)}` : 'Response date to be announced'}
  function idOf(row) {return isBiz ? row.solicitation_number : row.id}
  function urlFor(row) {return `?${isBiz ? 'sol' : 'role'}=${encodeURIComponent(idOf(row))}#opportunities`}
  function meta(label, value) {return `<div class="detail-fact"><small>${escape(label)}</small><strong>${escape(value || 'To be announced')}</strong></div>`}
  function section(label, value) {return value ? `<section><h4>${escape(label)}</h4><p>${escape(value)}</p></section>` : ''}
  function renderCard(row) {
    const currentStatus = status(row);
    return `<a class="opportunity-card" href="${urlFor(row)}" data-record="${escape(idOf(row))}"><div class="card-top"><span class="card-id">${escape(row.solicitation_number || 'OAV opportunity')}</span><span class="status ${currentStatus.toLowerCase()}">${escape(currentStatus)}</span></div><h3>${escape(titleOf(row))}</h3><p>${escape(summaryOf(row).slice(0,185))}${summaryOf(row).length > 185 ? '…' : ''}</p><div class="card-meta"><span>${escape(locationOf(row))}</span><span>${escape(deadlineOf(row))}</span></div></a>`;
  }
  function renderList() {
    const search = $('search').value.trim().toLowerCase();
    const place = $('location-filter').value;
    filtered = records.filter(row => (place === 'all' || locationOf(row) === place) && (!search || [titleOf(row),row.solicitation_number,locationOf(row),summaryOf(row),row.category].some(value => String(value || '').toLowerCase().includes(search))));
    $('results-count').textContent = `${filtered.length} public ${filtered.length === 1 ? 'opportunity' : 'opportunities'}${search || place !== 'all' ? ' match your search' : ''}`;
    $('results').innerHTML = filtered.length ? filtered.map(renderCard).join('') : '<div class="empty">No public opportunities match right now. Try a different search or check back as Odom AV publishes new work.</div>';
  }
  async function renderDetails() {
    const key = new URLSearchParams(location.search).get(isBiz ? 'sol' : 'role');
    const box = $('details');
    if (!key) {box.hidden = true;box.innerHTML = '';return}
    const row = records.find(item => idOf(item) === key);
    if (!row) {box.hidden = false;box.innerHTML = '<p>This public opportunity is no longer available.</p><button class="details-close" type="button" id="details-close">Close details</button>';return}
    const currentStatus = status(row);
    let sections = '';
    if (isBiz) {
      sections = section('Public overview',row.summary) + section('Schedule',row.schedule_text) + section('Requirements',row.requirements) + section('Amendments',row.amendments);
      if (row.contact_name || row.contact_email) {
        const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.contact_email || '') ? `<a href="mailto:${encodeURIComponent(row.contact_email)}">${escape(row.contact_email)}</a>` : '';
        sections += `<section><h4>Public contact</h4><p>${escape(row.contact_name || '')}${email ? `<br>${email}` : ''}</p></section>`;
      }
    } else {
      sections = section('Assignment overview',row.assignment_description) + section('Project schedule',row.schedule_text) + section('Experience',row.required_experience) + section('Certifications',row.required_certifications) + section('Equipment',row.required_equipment) + section('Dress requirements',row.dress_requirements);
    }
    box.hidden = false;
    box.innerHTML = `<div class="details-head"><div><span class="card-id">${escape(row.solicitation_number || 'OAV opportunity')}</span><h3>${escape(titleOf(row))}</h3><span class="status ${currentStatus.toLowerCase()}">${escape(currentStatus)}</span></div><button class="details-close" type="button" id="details-close" aria-label="Close opportunity details">Close</button></div><div class="details-grid">${meta('Location',locationOf(row))}${meta('Response deadline',date(row.response_deadline))}${meta(isBiz ? 'Category' : 'Crew needed',isBiz ? row.category : String(row.quantity ?? 'To be announced'))}${meta(isBiz ? 'Posted' : 'Starts',isBiz ? shortDate(row.posted_at) : date(row.starts_at))}${meta(isBiz ? 'Status' : 'Ends',isBiz ? currentStatus : date(row.ends_at))}${meta(isBiz ? 'Updated' : 'Rate',isBiz ? shortDate(row.updated_at) : row.pay_rate_text)}</div><div class="detail-sections">${sections || '<section><h4>Public details</h4><p>Odom AV will share more information soon.</p></section>'}<section id="public-files"><h4>Public files</h4><p>Checking for public files…</p></section></div><div class="detail-actions"><a class="button primary" href="${signIn}">Sign in to your ${isBiz ? 'subcontractor' : 'freelancer'} workspace</a><a class="button secondary" href="${join}">${escape(cfg.joinLabel)}</a></div>`;
    const files = $('public-files');
    if (!isBiz) {files.remove();return}
    try {
      const rows = await read('notice_files',{select:'file_name,storage_path',notice_id:`eq.${row.id}`,visibility:'eq.public',limit:'50'});
      if (!box.hidden && files.isConnected) files.innerHTML = `<h4>Public files</h4>${rows.length ? `<ul>${rows.map(file => {const path = String(file.storage_path || '').split('/').map(encodeURIComponent).join('/');const href = safeUrl(`${cfg.supabaseUrl}/storage/v1/object/public/notice-public/${path}`);return `<li><a href="${escape(href)}" target="_blank" rel="noopener">${escape(file.file_name)}</a></li>`}).join('')}</ul>` : '<p>No public files are attached.</p>'}`;
    } catch {if(files.isConnected) files.innerHTML = '<h4>Public files</h4><p>Public files are temporarily unavailable.</p>'}
  }
  function updateUrl(row) {history.pushState(null,'',row ? urlFor(row) : location.pathname + '#opportunities');renderDetails()}
  $('results').addEventListener('click',event => {const card = event.target.closest('[data-record]');if (!card) return;event.preventDefault();updateUrl(records.find(row => idOf(row) === card.dataset.record));$('details').scrollIntoView({behavior:'smooth',block:'start'})});
  $('details').addEventListener('click',event => {if (event.target.closest('#details-close')) updateUrl(null)});
  window.addEventListener('popstate',renderDetails);
  $('search').addEventListener('input',renderList);
  $('location-filter').addEventListener('change',renderList);
  (async () => {
    try {
      records = isBiz ? await read('notices',{select:'id,solicitation_number,title,category,location,summary,schedule_text,requirements,amendments,contact_name,contact_email,response_deadline,website_status,posted_at,updated_at',website_status:'in.(published,closed,awarded)',archived_at:'is.null',limit:'200'}) : await read('crew_opportunity_public',{select:'id,notice_id,role_name,title,solicitation_number,category,general_location,assignment_description,starts_at,ends_at,response_deadline,quantity,pay_rate_text,required_experience,required_certifications,required_equipment,dress_requirements,schedule_text,publication_status',limit:'200'});
      records.sort((a,b) => new Date(b.posted_at || b.starts_at || 0) - new Date(a.posted_at || a.starts_at || 0));
      const places = [...new Set(records.map(locationOf))].sort();
      $('location-filter').innerHTML = '<option value="all">All locations</option>' + places.map(place => `<option value="${escape(place)}">${escape(place)}</option>`).join('');
      renderList();await renderDetails();
    } catch (error) {
      console.error('Public opportunities could not load:',error);
      $('results-count').textContent = 'Live opportunities are temporarily unavailable.';
      $('results').innerHTML = '<div class="empty">We could not load the live listings right now. Please refresh the page or contact Odom AV.</div>';
    }
  })();
})();
