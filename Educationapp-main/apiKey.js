// apiKey.js - global API key manager
// Creates a small floating Settings button + modal to store the Gemini API key in localStorage

(function(){
  const STORAGE_KEY = 'geminiApiKey';

  function getSavedApiKey(){
    return localStorage.getItem(STORAGE_KEY) || '';
  }
  function setSavedApiKey(val){
    if(val) localStorage.setItem(STORAGE_KEY, val);
    else localStorage.removeItem(STORAGE_KEY);
    updateBadge();
    // dispatch event for other scripts
    window.dispatchEvent(new CustomEvent('geminiKeyChanged', { detail: { key: getSavedApiKey() } }));
  }

  // Expose helpers globally
  window.getSavedApiKey = getSavedApiKey;
  window.setSavedApiKey = setSavedApiKey;

  // Create floating button
  function createUI(){
    if(document.getElementById('apiKeyFloatingBtn')) return;

    const btn = document.createElement('button');
    btn.id = 'apiKeyFloatingBtn';
    btn.title = 'API Key settings';
    btn.innerHTML = '⚙️';
    Object.assign(btn.style,{
      position:'fixed',right:'18px',bottom:'18px',zIndex:9999,padding:'10px 12px',borderRadius:'10px',border:'none',background:'#fff',color:'#222',boxShadow:'0 6px 18px rgba(0,0,0,0.18)',cursor:'pointer'
    });
    btn.addEventListener('click',openModal);
    document.body.appendChild(btn);

    const badge = document.createElement('div');
    badge.id = 'apiKeyBadge';
    badge.style.position='absolute'; badge.style.right='2px'; badge.style.top='2px'; badge.style.background='#2ecc71'; badge.style.color='#fff'; badge.style.fontSize='11px'; badge.style.padding='2px 6px'; badge.style.borderRadius='8px'; badge.style.display='none';
    btn.appendChild(badge);
  }

  function updateBadge(){
    const badge = document.getElementById('apiKeyBadge');
    if(!badge) return;
    const k = getSavedApiKey();
    if(k && k.length>5){ badge.style.display='block'; badge.textContent='saved'; }
    else { badge.style.display='none'; }
  }

  function openModal(){
    if(document.getElementById('apiKeyModal')) return;
    const overlay = document.createElement('div'); overlay.id='apiKeyOverlay';
    Object.assign(overlay.style,{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:9998,display:'flex',alignItems:'center',justifyContent:'center'});

    const modal = document.createElement('div'); modal.id='apiKeyModal';
    Object.assign(modal.style,{background:'#fff',color:'#111',padding:'18px',borderRadius:'10px',width:'min(760px,95%)',boxShadow:'0 8px 30px rgba(0,0,0,0.25)'});

    modal.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <div style="font-weight:700;font-size:1.05rem">API Key Settings</div>
        <button id="apiKeyClose" style="border:none;background:transparent;font-size:1.1rem;cursor:pointer">✖</button>
      </div>
      <div style="margin-bottom:10px;color:#333">Save your Gemini API key here to use it across the app. Keys are stored only in your browser storage.</div>
      <input id="apiKeyModalInput" placeholder="Paste your Gemini API key here" style="width:100%;padding:10px;border-radius:8px;border:1px solid #ddd;font-family:monospace" />
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        <button id="apiKeyClear" style="padding:8px 12px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer">Clear</button>
        <button id="apiKeySave" style="padding:8px 12px;border-radius:8px;border:none;background:#4a90e2;color:#fff;cursor:pointer">Save</button>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const input = document.getElementById('apiKeyModalInput');
    input.value = getSavedApiKey();

    document.getElementById('apiKeyClose').addEventListener('click', closeModal);
    document.getElementById('apiKeySave').addEventListener('click', function(){ setSavedApiKey(input.value.trim()); closeModal(); syncAll(); });
    document.getElementById('apiKeyClear').addEventListener('click', function(){ setSavedApiKey(''); input.value=''; closeModal(); syncAll(); });
    overlay.addEventListener('click', function(e){ if(e.target===overlay) closeModal(); });
  }

  function closeModal(){ const overlay=document.getElementById('apiKeyOverlay'); if(overlay) overlay.remove(); }

  // Synchronize any local apiKey inputs on page (for pages that still have an input field)
  function syncAll(){ const val = getSavedApiKey(); const el = document.getElementById('apiKey'); if(el) el.value = val; }

  // Initialize
  document.addEventListener('DOMContentLoaded', function(){ createUI(); updateBadge(); syncAll(); });

})();
