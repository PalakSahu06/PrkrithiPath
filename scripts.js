/* scripts.js — PrakritiPath front-end demo logic */

// --- Util: small id generator
function uid(prefix='id'){
  return prefix + '-' + Math.random().toString(36).slice(2,9);
}

/* ROLE TAB handling for login/signup pages */
document.addEventListener('click', e => {
  if(e.target.classList && e.target.classList.contains('tab')){
    document.querySelectorAll('.tab').forEach(t=> t.classList.remove('active'));
    e.target.classList.add('active');
    // store selected role where needed
    const role = e.target.dataset.role;
    localStorage.setItem('selectedRole', role);
  }
}, false);

/* LOGIN — simple: redirect to role dashboards (no auth) */
function onLogin(e){
  e.preventDefault();
  const role = localStorage.getItem('selectedRole') || 'customer';
  if(role === 'farmer') window.location = 'farmer-dashboard.html';
  else if(role === 'company') window.location = 'company-dashboard.html';
  else window.location = 'customer-dashboard.html';
}

/* SIGNUP — store user (demo only) */
function onSignup(e){
  e.preventDefault();
  alert('Signup saved (demo). You will be redirected to login.');
  window.location = 'index.html';
}

/* --- Farmer: Add harvest submission (stores in localStorage) --- */
function captureLocation(){
  const status = document.getElementById('locStatus');
  if(!navigator.geolocation){
    status.textContent = 'Geolocation not supported';
    return;
  }
  status.textContent = 'Capturing...';
  navigator.geolocation.getCurrentPosition(pos => {
    const coords = pos.coords.latitude.toFixed(6) + ',' + pos.coords.longitude.toFixed(6);
    status.textContent = 'Location captured';
    status.dataset.coords = coords;
  }, err => {
    status.textContent = 'Permission denied / error';
  }, {enableHighAccuracy:false, timeout:10000});
}

function onAddHarvest(e){
  e.preventDefault();
  const name = document.getElementById('herb-name').value;
  const qty = document.getElementById('herb-qty').value;
  const photoInput = document.getElementById('herb-photo');
  const locSpan = document.getElementById('locStatus');

  const submission = {
    id: uid('sub'),
    herb:name,
    qty:qty,
    timestamp: Date.now(),
    loc: locSpan.dataset.coords || null,
    photoData: null,
    status: 'submitted'
  };

  // read photo as base64 (optional)
  if(photoInput && photoInput.files && photoInput.files[0]){
    const f = photoInput.files[0];
    const reader = new FileReader();
    reader.onload = function(ev){
      submission.photoData = ev.target.result;
      saveSubmission(submission);
    };
    reader.readAsDataURL(f);
  } else {
    saveSubmission(submission);
  }
}

function saveSubmission(sub){
  const arr = JSON.parse(localStorage.getItem('submissions') || '[]');
  arr.unshift(sub);
  localStorage.setItem('submissions', JSON.stringify(arr));
  alert('Harvest uploaded (demo). Company can now process and create a batch.');
  // refresh batch list (if on farmer page)
  if(document.getElementById('batchList')) renderFarmerBatches();
  // reset form
  document.getElementById('harvestForm').reset();
  document.getElementById('locStatus').textContent = 'Location not captured';
  document.getElementById('locStatus').dataset.coords = '';
}

/* render farmer batches */
function renderFarmerBatches(){
  const list = document.getElementById('batchList');
  const subs = JSON.parse(localStorage.getItem('submissions') || '[]');
  if(!list) return;
  if(subs.length === 0) list.innerHTML='No submissions yet.';
  else {
    list.innerHTML = subs.map(s => {
      return `<div class="batchItem">
        <strong>${s.herb}</strong> — ${s.qty} kg<br/>
        <span class="small muted">ID: ${s.id} • ${new Date(s.timestamp).toLocaleString()}</span>
        <div class="row" style="margin-top:8px">
          ${s.loc ? `<a class="small" href="https://www.google.com/maps/search/?api=1&query=${s.loc}" target="_blank">View Location</a>` : ''}
          <a class="small" href="#" onclick="viewSubmission('${s.id}')">View</a>
        </div>
      </div>`;
    }).join('');
  }
}
function viewSubmission(id){
  const subs = JSON.parse(localStorage.getItem('submissions') || '[]');
  const s = subs.find(x=>x.id===id);
  if(!s) return alert('Not found');
  let html = `Herb: ${s.herb}\nQty: ${s.qty}\nID: ${s.id}\nTime: ${new Date(s.timestamp).toLocaleString()}`;
  if(s.photoData) {
    const w = window.open('');
    w.document.write(`<img src="${s.photoData}" style="max-width:90%;display:block;margin:12px auto"/><pre>${html}</pre>`);
  } else alert(html);
}

/* On company dashboard: render pending submissions */
function renderPending(){
  const container = document.getElementById('pendingList');
  const arr = JSON.parse(localStorage.getItem('submissions') || '[]');
  if(!container) return;
  if(arr.length===0) container.innerHTML = 'No pending submissions.';
  else {
    container.innerHTML = arr.map(s => {
      return `<div class="batchItem">
        <strong>${s.herb}</strong> — ${s.qty} kg<br/>
        <span class="small muted">ID: ${s.id}</span>
        <div class="row" style="margin-top:8px">
          <button class="btn small" onclick="prefillProcess('${s.id}')">Process</button>
          <a class="small" href="#" onclick="viewSubmission('${s.id}')">View</a>
        </div>
      </div>`
    }).join('');
  }
}

function prefillProcess(id){
  document.getElementById('batch-submission').value = id;
  window.scrollTo(0,document.body.scrollHeight);
}

/* Create a batch and generate QR linking to product page */
function onCreateBatch(e){
  e.preventDefault();
  const submissionId = document.getElementById('batch-submission').value || uid('manual');
  const notes = document.getElementById('process-notes').value;
  const qlink = document.getElementById('quality-link').value;

  const batch = {
    id: uid('batch'),
    submissionId,
    notes,
    quality: qlink,
    created: Date.now()
  };

  const batches = JSON.parse(localStorage.getItem('batches') || '[]');
  batches.unshift(batch);
  localStorage.setItem('batches', JSON.stringify(batches));

  // generate QR pointing to product page: product.html?id=<batch.id>
  const url = location.origin + location.pathname.replace(/index\.html|signup\.html|farmer-dashboard\.html|company-dashboard\.html|customer-dashboard\.html|scan\.html|product\.html/g, '') + `product.html?id=${batch.id}`;
  // Some servers open as file:// — in that case produce relative link:
  const relativeUrl = `product.html?id=${batch.id}`;

  // show qrcode (use qrcode lib if available)
  const qarea = document.getElementById('qrcodeArea');
  qarea.innerHTML = `<p class="small muted">Product Link: <a href="${relativeUrl}" target="_blank">${relativeUrl}</a></p><div id="qrgen"></div>`;

  if(window.QRCode){
    new QRCode(document.getElementById("qrgen"), {
      text: relativeUrl,
      width: 150,
      height: 150
    });
  } else {
    qarea.innerHTML += '<p class="small muted">QR lib not loaded.</p>';
  }

  alert('Batch created. QR is visible below.');
  renderPending();
}

/* load product by id (display timeline) */
function loadProductFromStorage(idOrUrl){
  // parse id param if it's a full url: product.html?id=xxx
  let id = idOrUrl;
  if(idOrUrl.includes('?id=')){
    id = idOrUrl.split('?id=')[1];
  }
  const batches = JSON.parse(localStorage.getItem('batches') || '[]');
  const batch = batches.find(b => b.id === id);
  const productCard = document.getElementById('productCard');
  if(!batch){
    productCard.innerHTML = '<p class="small muted">Product not found or QR invalid.</p>';
    return;
  }
  document.getElementById('prodName').textContent = `Batch: ${batch.id}`;
  const subs = JSON.parse(localStorage.getItem('submissions') || '[]');
  const sub = subs.find(s => s.id === batch.submissionId);
  const media = document.getElementById('prodMedia');
  media.innerHTML = sub && sub.photoData ? `<img src="${sub.photoData}" style="max-width:260px;border-radius:8px;"/>` : '';
  const tl = document.getElementById('timeline');
  tl.innerHTML = `
    <div class="timeline-item"><div class="dot"></div><div><strong>Harvested</strong><div class="small muted">${sub ? `${sub.herb} • ${sub.qty} kg • ${sub.loc ? 'location available' : 'location missing'}` : 'N/A'}</div></div></div>
    <div class="timeline-item"><div class="dot"></div><div><strong>Processed</strong><div class="small muted">${batch.notes || 'No notes'}</div></div></div>
    <div class="timeline-item"><div class="dot"></div><div><strong>Quality</strong><div class="small muted">${batch.quality || 'No report'}</div></div></div>
    <div class="timeline-item"><div class="dot"></div><div><strong>Batch ID</strong><div class="small muted">${batch.id}</div></div></div>
  `;
  document.getElementById('prodMeta').textContent = `Created: ${new Date(batch.created).toLocaleString()}`;
}

/* open product from customer dashboard input */
function openProduct(){
  const v = document.getElementById('productId').value.trim();
  if(!v) return alert('Enter product URL or id');
  // if user paste full url or relative, redirect
  if(v.startsWith('http') || v.includes('product.html')) {
    window.location.href = v;
  } else {
    window.location.href = `product.html?id=${v}`;
  }
}

/* On load, render lists if applicable */
window.addEventListener('load', ()=> {
  renderFarmerBatches();
  renderPending();
});
