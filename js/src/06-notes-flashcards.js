/* ---- v20: Study Notes Sub-Navigation (Formulas, Glossary, Victers, Focus Guidance) ---- */
var FORMULAS = [], GLOSSARY = [], VICTERS_DATA = { portals: [], playlists: [] }, FOCUS_DATA = { subjects: [], examStrategy: [], revisionSprint: [] };
var STUDY_DATA_STATE = { loaded: false, promise: null };
function ensureStudyData(){
  if(STUDY_DATA_STATE.loaded) return Promise.resolve();
  if(STUDY_DATA_STATE.promise) return STUDY_DATA_STATE.promise;
  STUDY_DATA_STATE.promise = fetch("/data/study-data.json").then(function(r){
    if(!r.ok) throw new Error("Failed to load study data");
    return r.json();
  }).then(function(d){
    FORMULAS = Array.isArray(d.formulas) ? d.formulas : [];
    GLOSSARY = Array.isArray(d.glossary) ? d.glossary : [];
    VICTERS_DATA = d.victers || { portals: [], playlists: [] };
    FOCUS_DATA = d.focus || { subjects: [], examStrategy: [], revisionSprint: [] };
    STUDY_DATA_STATE.loaded = true;
  }).catch(function(err){
    STUDY_DATA_STATE.promise = null;
    throw err;
  });
  return STUDY_DATA_STATE.promise;
}
function initNotesSubNav(){
  var nav = $('notesSubNav');
  if(!nav) return;
  var curActive = nav.querySelector('[data-notes-view].active');
  if(curActive && window.innerWidth <= 768){
    setTimeout(function(){ curActive.scrollIntoView({ inline: 'center', behavior: 'smooth', block: 'nearest' }); }, 100);
  }
  nav.addEventListener('click', function(e){
    var chip = e.target.closest('[data-notes-view]');
    if(!chip) return;
    nav.querySelectorAll('[data-notes-view]').forEach(function(b){
      var on = b === chip;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if(window.innerWidth <= 768){
      chip.scrollIntoView({ inline: 'center', behavior: 'smooth', block: 'nearest' });
    }
    var view = chip.dataset.notesView;
    var body = $('notesBody');
    var aux = $('notesAuxView');
    if(!body || !aux) return;
    
    if(view === 'resources'){
      body.style.display = 'block';
      aux.hidden = true;
      aux.innerHTML = '';
    } else {
      body.style.display = 'none';
      aux.hidden = false;
      var renderAux = function(){
        var activeChip = nav.querySelector('[data-notes-view].active');
        if(!activeChip || activeChip.dataset.notesView !== view) return;
        if(view === 'formulas') renderFormulasView(aux);
        else if(view === 'glossary') renderGlossaryView(aux);
        else if(view === 'victers') renderVictersView(aux);
        else if(view === 'focus') renderFocusView(aux);
      };
      if(STUDY_DATA_STATE.loaded){
        renderAux();
      } else {
        aux.innerHTML = skelRows(4);
        ensureStudyData().then(renderAux).catch(function(){
          var activeChip = nav.querySelector('[data-notes-view].active');
          if(!activeChip || activeChip.dataset.notesView !== view) return;
          aux.innerHTML = '<div class="empty"><i class="fa-solid fa-triangle-exclamation"></i><p>Could not load study tools data.</p><button class="btn btn-outline btn-sm" type="button" data-retry-study>Retry</button></div>';
          var rb = aux.querySelector('[data-retry-study]');
          if(rb) rb.addEventListener('click', function(){ chip.click(); });
        });
      }
    }
  });
}

var FORMULA_FILTERS = { cls: 'all', subj: 'all', search: '' };
function renderFormulasView(container){
  var q = (FORMULA_FILTERS.search || '').toLowerCase().trim();
  var list = FORMULAS.filter(function(f){
    var matchCls = FORMULA_FILTERS.cls === 'all' || f.cls === FORMULA_FILTERS.cls;
    var matchSubj = FORMULA_FILTERS.subj === 'all' || f.subj === FORMULA_FILTERS.subj;
    var matchQ = !q || (f.title && f.title.toLowerCase().indexOf(q) !== -1) ||
                 (f.eq && f.eq.toLowerCase().indexOf(q) !== -1) ||
                 (f.vars && f.vars.toLowerCase().indexOf(q) !== -1) ||
                 (f.desc && f.desc.toLowerCase().indexOf(q) !== -1) ||
                 (f.chapter && f.chapter.toLowerCase().indexOf(q) !== -1);
    return matchCls && matchSubj && matchQ;
  });
  
  var out = '<div style="margin-bottom:.85rem;">'
    + '<h3 style="margin:0 0 .2rem;font-size:1.15rem;color:var(--text-heading);"><i class="fa-solid fa-square-root-variable" aria-hidden="true"></i> Formulas &amp; Laws Library</h3>'
    + '<p style="margin:0;font-size:.82rem;color:var(--text-muted);">Verified reference for Classes 8–10 following Kerala SCERT syllabus. Includes SI units, conditions, worked examples and common mistakes.</p>'
    + '</div>';
    
  out += '<div class="formula-controls" style="background:var(--card-bg);border:1px solid var(--border);border-radius:var(--r-lg);padding:.85rem;margin-bottom:1rem;display:flex;flex-direction:column;gap:.65rem;">'
    // Search box and Print button on the SAME row
    + '<div class="formula-search-row" style="display:flex;gap:8px;align-items:center;width:100%;">'
    + '<div style="position:relative;flex:1;min-width:0;">'
    + '<i class="fa-solid fa-magnifying-glass" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--text-muted);font-size:.8rem;"></i>'
    + '<input type="search" id="formulaSearchInput" placeholder="Search formulas, laws, variables or chapter..." value="' + esc(FORMULA_FILTERS.search) + '" style="width:100%;height:44px;padding:0 .8rem 0 2.2rem;border:1px solid var(--border);border-radius:var(--r-md);background:var(--surface-2);color:var(--text-heading);font-size:16px;box-sizing:border-box;">'
    + '</div>'
    + '<button class="btn btn-ghost btn-sm btn-print-formula" type="button" data-print-study title="Print formulas" aria-label="Print formulas" style="flex:none;min-width:44px;height:44px;padding:0 12px;border:1px solid var(--border);border-radius:var(--r-md);box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;"><i class="fa-solid fa-print"></i> <span style="font-size:.8rem;font-weight:600;">Print</span></button>'
    + '</div>'
    
    // Class chips single scrolling row (no wrapping, no orphan Class 8)
    + '<div class="chip-row scroll" id="formClsRow" style="display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap;padding:2px 0 4px;-webkit-overflow-scrolling:touch;">'
    + '<button class="chip' + (FORMULA_FILTERS.cls === 'all' ? ' active' : '') + '" type="button" data-form-cls="all" style="flex-shrink:0;">All Classes</button>'
    + '<button class="chip' + (FORMULA_FILTERS.cls === '10' ? ' active' : '') + '" type="button" data-form-cls="10" style="flex-shrink:0;">Class 10</button>'
    + '<button class="chip' + (FORMULA_FILTERS.cls === '9' ? ' active' : '') + '" type="button" data-form-cls="9" style="flex-shrink:0;">Class 9</button>'
    + '<button class="chip' + (FORMULA_FILTERS.cls === '8' ? ' active' : '') + '" type="button" data-form-cls="8" style="flex-shrink:0;">Class 8</button>'
    + '</div>'
    
    // Subject chips single scrolling row
    + '<div class="chip-row scroll" id="formSubjRow" style="display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap;padding:2px 0 4px;-webkit-overflow-scrolling:touch;">'
    + '<button class="chip' + (FORMULA_FILTERS.subj === 'all' ? ' active' : '') + '" type="button" data-form-subj="all" style="flex-shrink:0;">All Subjects (' + FORMULAS.length + ')</button>'
    + '<button class="chip' + (FORMULA_FILTERS.subj === 'physics' ? ' active' : '') + '" type="button" data-form-subj="physics" style="flex-shrink:0;"><i class="fa-solid fa-bolt"></i> Physics</button>'
    + '<button class="chip' + (FORMULA_FILTERS.subj === 'chemistry' ? ' active' : '') + '" type="button" data-form-subj="chemistry" style="flex-shrink:0;"><i class="fa-solid fa-flask-vial"></i> Chemistry</button>'
    + '<button class="chip' + (FORMULA_FILTERS.subj === 'maths' ? ' active' : '') + '" type="button" data-form-subj="maths" style="flex-shrink:0;"><i class="fa-solid fa-square-root-variable"></i> Mathematics</button>'
    + '<button class="chip' + (FORMULA_FILTERS.subj === 'biology' ? ' active' : '') + '" type="button" data-form-subj="biology" style="flex-shrink:0;"><i class="fa-solid fa-dna"></i> Biology</button>'
    + '</div>'
    + '</div>';

  var hasFormulaFilters = !!(FORMULA_FILTERS.search || FORMULA_FILTERS.cls !== 'all' || FORMULA_FILTERS.subj !== 'all');
  out += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.65rem;font-size:.82rem;color:var(--text-muted);">'
    + '<span>Showing <strong id="formulaMatchCount">' + list.length + '</strong> verified formulas &amp; laws</span>'
    + '<button class="btn btn-ghost btn-sm" id="resetFormulaFiltersBtn" type="button" style="padding:.2rem .5rem;font-size:.78rem;"' + (hasFormulaFilters ? '' : ' hidden') + '>Reset filters</button>'
    + '</div>';

  out += '<div class="formula-grid">';
  if(!list.length){
    out += '<div style="grid-column:1/-1;padding:2rem;text-align:center;background:var(--card-bg);border:1px solid var(--border);border-radius:var(--r-lg);"><i class="fa-solid fa-magnifying-glass" style="font-size:1.5rem;color:var(--text-muted);margin-bottom:.5rem;"></i><p class="section-note">No formulas matching your search or filters.</p></div>';
  } else {
    out += '<div id="formulaSearchEmpty" hidden style="grid-column:1/-1;padding:2rem;text-align:center;background:var(--card-bg);border:1px solid var(--border);border-radius:var(--r-lg);"><i class="fa-solid fa-magnifying-glass" style="font-size:1.5rem;color:var(--text-muted);margin-bottom:.5rem;"></i><p class="section-note">No formulas matching your search or filters.</p></div>';
    list.forEach(function(f, idx){
      var subjIcon = f.subj === 'physics' ? 'fa-bolt' : (f.subj === 'chemistry' ? 'fa-flask-vial' : (f.subj === 'maths' ? 'fa-square-root-variable' : 'fa-dna'));
      var fHay = [f.title, f.eq, f.vars, f.desc, f.chapter].filter(Boolean).join(' ').toLowerCase();
      out += '<div class="formula-card" data-hay="' + esc(fHay) + '" style="display:flex;flex-direction:column;justify-content:space-between;border:1px solid var(--border);border-radius:var(--r-lg);padding:1.1rem;background:var(--card-bg);">'
        + '<div>'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.4rem;flex-wrap:wrap;gap:.3rem;">'
        + '<span class="formula-subj"><i class="fa-solid ' + subjIcon + '"></i> ' + esc(f.subj) + ' · Class ' + esc(f.cls) + '</span>'
        + (f.chapter ? '<span style="font-size:.7rem;color:var(--text-muted);background:var(--surface-2);padding:.15rem .45rem;border-radius:4px;">' + esc(f.chapter) + '</span>' : '')
        + '</div>'
        + '<h4 class="formula-title" style="font-size:1.02rem;font-weight:700;color:var(--text-heading);margin-bottom:.5rem;">' + esc(f.title) + '</h4>'
        // Formula box with sideways scroll and fixed 44px copy button slot
        + '<div class="formula-box-wrap" style="position:relative;display:flex;align-items:center;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--r-md);overflow:hidden;margin:.5rem 0;">'
        + '<div class="formula-eq-scroll" style="flex:1;min-width:0;overflow-x:auto;padding:.65rem .85rem;font-size:.95rem;font-weight:700;color:var(--primary);white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch;">'
        + esc(f.eq)
        + '</div>'
        + '<button type="button" class="btn btn-ghost icon-btn formula-copy-btn" title="Click to copy formula" aria-label="Copy ' + esc(f.title) + ' formula" data-copy-eq="' + esc(f.eq) + '" style="width:44px;min-width:44px;height:44px;min-height:44px;flex-shrink:0;border:none;border-left:1px solid var(--border);border-radius:0;background:var(--card-bg);color:var(--primary);cursor:pointer;display:flex;align-items:center;justify-content:center;">'
        + '<i class="fa-regular fa-copy" style="font-size:.9rem;"></i>'
        + '</button>'
        + '</div>'
        + '<div class="formula-vars" style="margin-top:.6rem;font-size:.8rem;color:var(--text-muted);line-height:1.45;"><strong>Symbols &amp; Units:</strong> ' + esc(f.vars) + '</div>'
        + '<p style="margin-top:.45rem;font-size:.82rem;color:var(--text-main);line-height:1.45;">' + esc(f.desc) + '</p>'
        + '</div>';

      if(f.conditions || f.example || f.mistakes){
        out += '<details style="margin-top:.75rem;padding-top:.5rem;border-top:1px dashed var(--border);font-size:.78rem;color:var(--text-muted);">'
          + '<summary style="cursor:pointer;color:var(--primary);font-weight:600;padding:.2rem 0;user-select:none;"><i class="fa-solid fa-lightbulb" style="margin-right:4px;"></i> Worked Example &amp; Common Pitfalls</summary>'
          + '<div style="margin-top:.5rem;display:flex;flex-direction:column;gap:.4rem;padding-left:.3rem;">'
          + (f.conditions ? '<div><strong style="color:var(--text-heading);">Conditions:</strong> ' + esc(f.conditions) + '</div>' : '')
          + (f.example ? '<div style="background:var(--surface-2);padding:.4rem .6rem;border-radius:var(--r-sm);"><strong style="color:var(--text-heading);">Example:</strong> ' + esc(f.example) + '</div>' : '')
          + (f.mistakes ? '<div style="color:var(--warn-text);"><i class="fa-solid fa-triangle-exclamation" style="margin-right:3px;"></i> <strong style="color:var(--text-heading);">Common Mistake:</strong> ' + esc(f.mistakes) + '</div>' : '')
          + (f.ref ? '<div style="font-size:.72rem;color:var(--text-muted);"><i class="fa-solid fa-book" style="margin-right:3px;"></i> ' + esc(f.ref) + '</div>' : '')
          + '</div>'
          + '</details>';
      }
      out += '</div>';
    });
  }
  out += '</div>';
  container.innerHTML = out;
  
  container.querySelectorAll('[data-form-cls]').forEach(function(btn){
    btn.addEventListener('click', function(){
      FORMULA_FILTERS.cls = btn.dataset.formCls;
      renderFormulasView(container);
    });
  });
  container.querySelectorAll('[data-form-subj]').forEach(function(btn){
    btn.addEventListener('click', function(){
      FORMULA_FILTERS.subj = btn.dataset.formSubj;
      renderFormulasView(container);
    });
  });
  var searchInput = container.querySelector('#formulaSearchInput');
  if(searchInput){
    searchInput.addEventListener('input', function(){
      FORMULA_FILTERS.search = searchInput.value;
      var term = searchInput.value.toLowerCase().trim();
      var cards = container.querySelectorAll('.formula-card');
      var matchedCount = 0;
      cards.forEach(function(card){
        var text = card.dataset.hay || (card.textContent || '').toLowerCase();
        var match = !term || text.indexOf(term) !== -1;
        card.style.display = match ? 'flex' : 'none';
        if(match) matchedCount++;
      });
      var countEl = container.querySelector('#formulaMatchCount');
      if(countEl) countEl.textContent = String(matchedCount);
      var emptyEl = container.querySelector('#formulaSearchEmpty');
      if(emptyEl) emptyEl.hidden = matchedCount > 0;
      var resetEl = container.querySelector('#resetFormulaFiltersBtn');
      if(resetEl) resetEl.hidden = !(FORMULA_FILTERS.search || FORMULA_FILTERS.cls !== 'all' || FORMULA_FILTERS.subj !== 'all');
    });
  }
  var resetBtn = container.querySelector('#resetFormulaFiltersBtn');
  if(resetBtn){
    resetBtn.addEventListener('click', function(){
      FORMULA_FILTERS = { cls: 'all', subj: 'all', search: '' };
      renderFormulasView(container);
    });
  }
  if(!container.dataset.copyInit){
    container.dataset.copyInit='1';
    container.addEventListener('click', function(e){
      var box = e.target.closest('[data-copy-eq]');
      if(!box) return;
      var text = box.dataset.copyEq;
      var showOk = function(){
        var ic = box.querySelector('i');
        if(ic){ ic.className = 'fa-solid fa-check'; setTimeout(function(){ ic.className = 'fa-regular fa-copy'; }, 1400); }
        toast('Formula copied: ' + text);
      };
      var fallbackCopy = function(){
        try{
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly','');
          ta.style.cssText = 'position:fixed;left:-9999px;opacity:0';
          document.body.appendChild(ta);
          ta.select();
          var ok = document.execCommand && document.execCommand('copy');
          ta.remove();
          if(ok){ showOk(); return; }
        }catch(err){}
        toast('Could not copy on this device');
      };
      if(!navigator.clipboard || !navigator.clipboard.writeText){
        fallbackCopy();
        return;
      }
      navigator.clipboard.writeText(text).then(showOk).catch(fallbackCopy);
    });
  }
}

var GLOSSARY_FILTERS = { cls: 'all', subj: 'all', search: '' };
function renderGlossaryView(container){
  var q = (GLOSSARY_FILTERS.search || '').toLowerCase().trim();
  var list = GLOSSARY.filter(function(g){
    var matchCls = GLOSSARY_FILTERS.cls === 'all' || g.cls === GLOSSARY_FILTERS.cls || g.cls === '8-10';
    var matchSubj = GLOSSARY_FILTERS.subj === 'all' || g.subj === GLOSSARY_FILTERS.subj;
    var matchQ = !q || (g.en && g.en.toLowerCase().indexOf(q) !== -1) ||
                 (g.ml && g.ml.toLowerCase().indexOf(q) !== -1) ||
                 (g.desc_ml && g.desc_ml.toLowerCase().indexOf(q) !== -1) ||
                 (g.desc_en && g.desc_en.toLowerCase().indexOf(q) !== -1) ||
                 (g.synonyms && g.synonyms.toLowerCase().indexOf(q) !== -1);
    return matchCls && matchSubj && matchQ;
  });

  var out = '<div style="margin-bottom:.85rem;">'
    + '<h3 style="margin:0 0 .2rem;font-size:1.15rem;color:var(--text-heading);"><i class="fa-solid fa-language" aria-hidden="true"></i> Malayalam–English Academic Glossary</h3>'
    + '<p style="margin:0;font-size:.82rem;color:var(--text-muted);">Parallel textbook terminology dictionary for Classes 8–10 Kerala SCERT curriculum across Sciences, Mathematics, Social Studies and ICT.</p>'
    + '</div>';

  out += '<div class="glossary-controls" style="background:var(--card-bg);border:1px solid var(--border);border-radius:var(--r-lg);padding:.85rem;margin-bottom:1rem;display:flex;flex-direction:column;gap:.65rem;">'
    // Search box and Print button on the same row
    + '<div class="glossary-search-row" style="display:flex;gap:8px;align-items:center;width:100%;">'
    + '<div style="position:relative;flex:1;min-width:0;">'
    + '<i class="fa-solid fa-magnifying-glass" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--text-muted);font-size:.8rem;"></i>'
    + '<input type="search" id="glossarySearchInput" placeholder="Search in English or മലയാളം (e.g. Refraction, അപവർത്തനം)..." value="' + esc(GLOSSARY_FILTERS.search) + '" style="width:100%;height:44px;padding:0 .8rem 0 2.2rem;border:1px solid var(--border);border-radius:var(--r-md);background:var(--surface-2);color:var(--text-heading);font-size:16px;box-sizing:border-box;">'
    + '</div>'
    + '<button class="btn btn-ghost btn-sm btn-print-glossary" type="button" data-print-study title="Print glossary" aria-label="Print glossary" style="flex:none;min-width:44px;height:44px;padding:0 12px;border:1px solid var(--border);border-radius:var(--r-md);box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;"><i class="fa-solid fa-print"></i> <span style="font-size:.8rem;font-weight:600;">Print</span></button>'
    + '</div>'
    
    // Class chips single scrolling row
    + '<div class="chip-row scroll" id="glossClsRow" style="display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap;padding:2px 0 4px;-webkit-overflow-scrolling:touch;">'
    + '<button class="chip' + (GLOSSARY_FILTERS.cls === 'all' ? ' active' : '') + '" type="button" data-gloss-cls="all" style="flex-shrink:0;">All Classes</button>'
    + '<button class="chip' + (GLOSSARY_FILTERS.cls === '10' ? ' active' : '') + '" type="button" data-gloss-cls="10" style="flex-shrink:0;">Class 10</button>'
    + '<button class="chip' + (GLOSSARY_FILTERS.cls === '9' ? ' active' : '') + '" type="button" data-gloss-cls="9" style="flex-shrink:0;">Class 9</button>'
    + '<button class="chip' + (GLOSSARY_FILTERS.cls === '8' ? ' active' : '') + '" type="button" data-gloss-cls="8" style="flex-shrink:0;">Class 8</button>'
    + '</div>'
    
    // Subject chips single scrolling row
    + '<div class="chip-row scroll" id="glossSubjRow" style="display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap;padding:2px 0 4px;-webkit-overflow-scrolling:touch;">'
    + '<button class="chip' + (GLOSSARY_FILTERS.subj === 'all' ? ' active' : '') + '" type="button" data-gloss-subj="all" style="flex-shrink:0;">All Subjects (' + GLOSSARY.length + ')</button>'
    + '<button class="chip' + (GLOSSARY_FILTERS.subj === 'physics' ? ' active' : '') + '" type="button" data-gloss-subj="physics" style="flex-shrink:0;"><i class="fa-solid fa-bolt"></i> Physics</button>'
    + '<button class="chip' + (GLOSSARY_FILTERS.subj === 'chemistry' ? ' active' : '') + '" type="button" data-gloss-subj="chemistry" style="flex-shrink:0;"><i class="fa-solid fa-flask-vial"></i> Chemistry</button>'
    + '<button class="chip' + (GLOSSARY_FILTERS.subj === 'biology' ? ' active' : '') + '" type="button" data-gloss-subj="biology" style="flex-shrink:0;"><i class="fa-solid fa-dna"></i> Biology</button>'
    + '<button class="chip' + (GLOSSARY_FILTERS.subj === 'maths' ? ' active' : '') + '" type="button" data-gloss-subj="maths" style="flex-shrink:0;"><i class="fa-solid fa-square-root-variable"></i> Mathematics</button>'
    + '<button class="chip' + (GLOSSARY_FILTERS.subj === 'ss' ? ' active' : '') + '" type="button" data-gloss-subj="ss" style="flex-shrink:0;"><i class="fa-solid fa-landmark"></i> Social Science</button>'
    + '<button class="chip' + (GLOSSARY_FILTERS.subj === 'ict' ? ' active' : '') + '" type="button" data-gloss-subj="ict" style="flex-shrink:0;"><i class="fa-solid fa-laptop-code"></i> ICT</button>'
    + '</div>'
    + '</div>';

  var hasGlossFilters = !!(GLOSSARY_FILTERS.search || GLOSSARY_FILTERS.cls !== 'all' || GLOSSARY_FILTERS.subj !== 'all');
  out += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.65rem;font-size:.82rem;color:var(--text-muted);">'
    + '<span>Showing <strong id="glossaryMatchCount">' + list.length + '</strong> academic terminology entries</span>'
    + '<button class="btn btn-ghost btn-sm" id="resetGlossaryFiltersBtn" type="button" style="padding:.2rem .5rem;font-size:.78rem;"' + (hasGlossFilters ? '' : ' hidden') + '>Reset filters</button>'
    + '</div>';

  out += '<div class="glossary-grid" id="glossaryGrid" style="display:grid;grid-template-columns:repeat(auto-fill, minmax(290px, 1fr));gap:.85rem;">';
  if(!list.length){
    out += '<div style="grid-column:1/-1;padding:2rem;text-align:center;background:var(--card-bg);border:1px solid var(--border);border-radius:var(--r-lg);"><i class="fa-solid fa-magnifying-glass" style="font-size:1.5rem;color:var(--text-muted);margin-bottom:.5rem;"></i><p class="section-note">No terms matching your search or filters.</p></div>';
  } else {
    out += '<div id="glossarySearchEmpty" hidden style="grid-column:1/-1;padding:2rem;text-align:center;background:var(--card-bg);border:1px solid var(--border);border-radius:var(--r-lg);"><i class="fa-solid fa-magnifying-glass" style="font-size:1.5rem;color:var(--text-muted);margin-bottom:.5rem;"></i><p class="section-note">No terms matching your search or filters.</p></div>';
    list.forEach(function(g){
      var gHay = [g.en, g.ml, g.desc_ml, g.desc_en, g.synonyms].filter(Boolean).join(' ').toLowerCase();
      out += '<div class="glossary-card" data-hay="' + esc(gHay) + '" style="background:var(--card-bg);border:1px solid var(--border);border-radius:var(--r-md);padding:1rem;display:flex;flex-direction:column;justify-content:space-between;">'
        + '<div>'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.3rem;gap:.4rem;">'
        + '<span class="badge" style="background:var(--primary-soft);color:var(--primary);font-size:.68rem;text-transform:uppercase;font-weight:700;">' + esc(g.subj) + ' · Class ' + esc(g.cls) + '</span>'
        + (g.chapter ? '<span style="font-size:.7rem;color:var(--text-muted);">' + esc(g.chapter) + '</span>' : '')
        + '</div>'
        + '<h4 class="glossary-en" style="font-size:1.05rem;font-weight:700;color:var(--text-heading);margin-bottom:.25rem;">' + esc(g.en) + '</h4>'
        + '<div class="glossary-ml" style="font-size:1.15rem;font-weight:700;color:var(--primary);margin-bottom:.55rem;line-height:1.3;font-family:&quot;Noto Sans Malayalam&quot;, sans-serif;">' + esc(g.ml) + '</div>'
        + '<div class="glossary-desc" style="font-size:.84rem;color:var(--text-heading);line-height:1.45;margin-bottom:.45rem;">' + esc(g.desc_ml) + '</div>'
        + (g.desc_en ? '<div style="font-size:.78rem;color:var(--text-muted);line-height:1.4;margin-bottom:.45rem;">' + esc(g.desc_en) + '</div>' : '')
        + '</div>'
        + '<div style="margin-top:.6rem;padding-top:.45rem;border-top:1px dashed var(--border);font-size:.75rem;color:var(--text-muted);">'
        + (g.example ? '<div style="margin-bottom:.2rem;"><strong>Example:</strong> ' + esc(g.example) + '</div>' : '')
        + (g.synonyms ? '<div><strong>Keywords:</strong> ' + esc(g.synonyms) + '</div>' : '')
        + '</div>'
        + '</div>';
    });
  }
  out += '</div>';
  container.innerHTML = out;

  container.querySelectorAll('[data-gloss-cls]').forEach(function(btn){
    btn.addEventListener('click', function(){
      GLOSSARY_FILTERS.cls = btn.dataset.glossCls;
      renderGlossaryView(container);
    });
  });
  container.querySelectorAll('[data-gloss-subj]').forEach(function(btn){
    btn.addEventListener('click', function(){
      GLOSSARY_FILTERS.subj = btn.dataset.glossSubj;
      renderGlossaryView(container);
    });
  });
  var searchInput = container.querySelector('#glossarySearchInput');
  if(searchInput){
    searchInput.addEventListener('input', function(){
      GLOSSARY_FILTERS.search = searchInput.value;
      var term = searchInput.value.toLowerCase().trim();
      var cards = container.querySelectorAll('.glossary-card');
      var matchedCount = 0;
      cards.forEach(function(card){
        var text = card.dataset.hay || (card.textContent || '').toLowerCase();
        var match = !term || text.indexOf(term) !== -1;
        card.style.display = match ? 'flex' : 'none';
        if(match) matchedCount++;
      });
      var countEl = container.querySelector('#glossaryMatchCount');
      if(countEl) countEl.textContent = String(matchedCount);
      var emptyEl = container.querySelector('#glossarySearchEmpty');
      if(emptyEl) emptyEl.hidden = matchedCount > 0;
      var resetEl = container.querySelector('#resetGlossaryFiltersBtn');
      if(resetEl) resetEl.hidden = !(GLOSSARY_FILTERS.search || GLOSSARY_FILTERS.cls !== 'all' || GLOSSARY_FILTERS.subj !== 'all');
    });
  }
  var resetBtn = container.querySelector('#resetGlossaryFiltersBtn');
  if(resetBtn){
    resetBtn.addEventListener('click', function(){
      GLOSSARY_FILTERS = { cls: 'all', subj: 'all', search: '' };
      renderGlossaryView(container);
    });
  }
}
var VICTERS_FILTERS = { cls: 'all' };
var VICTERS_EXPANDED = false;
function renderVictersView(container){
  var allPlaylists = VICTERS_DATA.playlists || [];
  var filtered = allPlaylists.filter(function(v){
    return VICTERS_FILTERS.cls === 'all' || v.cls === VICTERS_FILTERS.cls;
  });

  var out = '<div style="margin-bottom:1.2rem;">'
    + '<h3 style="margin:0 0 .2rem;font-size:1.15rem;color:var(--text-heading);"><i class="fa-solid fa-tv" aria-hidden="true"></i> KITE VICTERS First Bell Digital Learning Gateway</h3>'
    + '<p style="margin:0 0 .75rem;font-size:.82rem;color:var(--text-muted);">Kerala Government&#39;s official educational broadcast portal. Access live classroom television, chapter-wise digital lessons, and Samagra audio books.</p>'
    + '</div>';

  out += '<div style="margin-bottom:1.5rem;">'
    + '<h4 style="font-size:.92rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted);margin-bottom:.7rem;"><i class="fa-solid fa-building-columns" style="margin-right:6px;"></i> Official KITE &amp; VICTERS Portals</h4>'
    + '<div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:.85rem;">';
  
  (VICTERS_DATA.portals || []).forEach(function(p){
    out += '<a class="rc" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer" style="border:1px solid var(--border);border-radius:var(--r-md);padding:1rem;background:var(--card-bg);display:flex;flex-direction:column;justify-content:space-between;text-decoration:none;">'
      + '<div>'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.4rem;">'
      + '<span class="badge" style="background:var(--official-bg);color:var(--official);"><i class="fa-solid ' + esc(p.icon) + '"></i> ' + esc(p.badge) + '</span>'
      + '<i class="fa-solid fa-arrow-up-right-from-square" style="color:var(--text-muted);font-size:.78rem;"></i>'
      + '</div>'
      + '<h4 style="font-size:1rem;font-weight:700;color:var(--text-heading);margin-bottom:.35rem;">' + esc(p.name) + '</h4>'
      + '<p style="font-size:.82rem;color:var(--text-muted);line-height:1.4;margin:0;">' + esc(p.desc) + '</p>'
      + '</div>'
      + '<div style="margin-top:.7rem;padding-top:.45rem;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;font-size:.78rem;font-weight:600;color:var(--primary);">'
      + '<span>Open Official Portal</span>'
      + '<i class="fa-solid fa-chevron-right" style="font-size:.7rem;"></i>'
      + '</div>'
      + '</a>';
  });
  out += '</div></div>';

  out += '<div style="margin-top:1.5rem;">'
    + '<h4 style="font-size:.92rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted);margin:0 0 .5rem;"><i class="fa-solid fa-video" style="margin-right:6px;"></i> First Bell 2.0 Class Playlists (' + filtered.length + ')</h4>'
    + '<div class="chip-row scroll" id="victersClsRow" style="display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap;padding:2px 0 8px;margin-bottom:12px;-webkit-overflow-scrolling:touch;">'
    + '<button class="chip' + (VICTERS_FILTERS.cls === 'all' ? ' active' : '') + '" type="button" data-vic-cls="all" style="flex-shrink:0;">All Classes (' + allPlaylists.length + ')</button>'
    + '<button class="chip' + (VICTERS_FILTERS.cls === '10' ? ' active' : '') + '" type="button" data-vic-cls="10" style="flex-shrink:0;">Class 10</button>'
    + '<button class="chip' + (VICTERS_FILTERS.cls === '9' ? ' active' : '') + '" type="button" data-vic-cls="9" style="flex-shrink:0;">Class 9</button>'
    + '<button class="chip' + (VICTERS_FILTERS.cls === '8' ? ' active' : '') + '" type="button" data-vic-cls="8" style="flex-shrink:0;">Class 8</button>'
    + '</div>'
    + '<div class="victers-playlist-grid" style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:.85rem;">';

  var visibleList = (VICTERS_EXPANDED || filtered.length <= 6) ? filtered : filtered.slice(0, 6);

  visibleList.forEach(function(v){
    out += '<a class="rc" href="' + esc(v.url) + '" target="_blank" rel="noopener noreferrer" style="border:1px solid var(--border);border-radius:var(--r-md);padding:1rem;background:var(--card-bg);display:flex;flex-direction:column;justify-content:space-between;text-decoration:none;">'
      + '<div>'
      + '<div class="fb-top" style="margin-bottom:.45rem;">'
      + '<span class="fb-badge"><i class="fa-solid fa-play"></i> First Bell 2.0</span>'
      + '<span class="fb-meta">Class ' + esc(v.cls) + ' · ' + esc(v.medium) + '</span>'
      + '</div>'
      + '<h4 class="rc-title" style="font-size:.98rem;font-weight:700;color:var(--text-heading);margin-bottom:.3rem;">' + esc(v.subj) + '</h4>'
      + '<p class="rc-desc" style="font-size:.8rem;color:var(--text-muted);line-height:1.45;margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">' + esc(v.desc) + '</p>'
      + '</div>'
      + '<div class="rc-foot" style="margin-top:.7rem;padding-top:.45rem;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;min-height:44px;font-size:.76rem;color:var(--text-muted);box-sizing:border-box;">'
      + '<span>Official KITE series</span>'
      + '<span style="display:inline-flex;align-items:center;gap:6px;min-height:44px;color:var(--primary);font-weight:600;">Open Lessons <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:.7rem;"></i></span>'
      + '</div>'
      + '</a>';
  });
  out += '</div>';

  if (!VICTERS_EXPANDED && filtered.length > 6) {
    out += '<div style="text-align:center;margin-top:1.2rem;">'
      + '<button type="button" class="btn btn-outline" id="victersShowAllBtn" style="width:100%;max-width:320px;min-height:44px;border-radius:999px;font-weight:600;"><i class="fa-solid fa-chevron-down"></i> Show all ' + filtered.length + ' playlists</button>'
      + '</div>';
  }

  out += '</div>';

  container.innerHTML = out;
  container.querySelectorAll('[data-vic-cls]').forEach(function(btn){
    btn.addEventListener('click', function(){
      VICTERS_FILTERS.cls = btn.dataset.vicCls;
      renderVictersView(container);
    });
  });
  var showAllBtn = container.querySelector('#victersShowAllBtn');
  if(showAllBtn){
    showAllBtn.addEventListener('click', function(){
      VICTERS_EXPANDED = true;
      renderVictersView(container);
    });
  }
}
var FOCUS_ACTIVE_TAB = 'subjects';
function renderFocusView(container){
  var out = '<div style="margin-bottom:1rem;">'
    + '<h3 style="margin:0 0 .2rem;font-size:1.15rem;color:var(--text-heading);"><i class="fa-solid fa-bullseye" aria-hidden="true"></i> SSLC Board Exam Preparation &amp; Guidance Centre</h3>'
    + '<p style="margin:0 0 .4rem;font-size:.84rem;color:var(--text-heading);font-weight:600;">' + esc(FOCUS_DATA.academicYear) + '</p>'
    + '<p style="margin:0 0 .75rem;font-size:.8rem;background:var(--warn-bg);border:1px solid var(--warn-border);color:var(--warn-text);padding:.55rem .8rem;border-radius:var(--r-md);"><i class="fa-solid fa-circle-info" style="margin-right:4px;"></i> ' + esc(FOCUS_DATA.disclaimer) + '</p>'
    + '</div>';

  out += '<div class="chip-row scroll" id="focusNavRow" style="margin-bottom:1.2rem;display:flex;gap:.4rem;">'
    + '<button class="chip' + (FOCUS_ACTIVE_TAB === 'subjects' ? ' active' : '') + '" type="button" data-focus-tab="subjects"><i class="fa-solid fa-book-open"></i> Subject Guidance (10 Subjects)</button>'
    + '<button class="chip' + (FOCUS_ACTIVE_TAB === 'strategy' ? ' active' : '') + '" type="button" data-focus-tab="strategy"><i class="fa-solid fa-chess-knight"></i> Exam Hall Tactics &amp; Step-Marking</button>'
    + '<button class="chip' + (FOCUS_ACTIVE_TAB === 'sprint' ? ' active' : '') + '" type="button" data-focus-tab="sprint"><i class="fa-solid fa-calendar-check"></i> 30-Day Revision Timetable</button>'
    + '</div>';

  if(FOCUS_ACTIVE_TAB === 'subjects'){
    out += '<div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(320px, 1fr));gap:1rem;">';
    (FOCUS_DATA.subjects || []).forEach(function(sub){
      out += '<div class="tile" style="display:flex;flex-direction:column;justify-content:space-between;padding:1.2rem;background:var(--card-bg);border:1px solid var(--border);border-radius:var(--r-lg);">'
        + '<div>'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.5rem;">'
        + '<h4 style="margin:0;color:var(--primary);font-size:1.08rem;font-weight:700;"><i class="fa-solid ' + esc(sub.icon) + '" style="margin-right:6px;"></i> ' + esc(sub.name) + '</h4>'
        + '</div>'
        + '<div style="font-size:.76rem;font-weight:700;color:var(--text-muted);background:var(--surface-2);padding:.2rem .5rem;border-radius:4px;display:inline-block;margin-bottom:.8rem;">' + esc(sub.weightage) + '</div>'
        + '<div style="margin-bottom:.8rem;">'
        + '<strong style="font-size:.8rem;text-transform:uppercase;letter-spacing:.04em;color:var(--text-heading);display:block;margin-bottom:.4rem;">High-Yield Revision Chapters:</strong>'
        + '<ul style="margin:0;padding-left:1.1rem;font-size:.82rem;color:var(--text-main);line-height:1.45;">';
      (sub.highYieldChapters || []).forEach(function(ch){
        out += '<li style="margin-bottom:.5rem;">'
          + '<strong style="color:var(--text-heading);">' + esc(ch.name) + '</strong> <span class="badge" style="background:var(--primary-soft);color:var(--primary);font-size:.68rem;">' + esc(ch.yield) + '</span><br>'
          + '<span style="color:var(--text-muted);font-size:.78rem;">' + esc(ch.topics) + '</span><br>'
          + '<span style="color:var(--official);font-size:.76rem;font-weight:500;"><i class="fa-solid fa-circle-check" style="margin-right:3px;"></i> ' + esc(ch.tips) + '</span>'
          + '</li>';
      });
      out += '</ul></div>'
        + '<div style="font-size:.78rem;color:var(--text-muted);margin-bottom:.8rem;"><strong style="color:var(--text-heading);">Question Patterns:</strong> ' + esc(sub.questionTypes) + '</div>'
        + '</div>'
        + '<div style="padding-top:.7rem;border-top:1px solid var(--border);display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;">'
        + (sub.hubLinks.notes ? '<a class="btn btn-sm btn-ghost" href="#search?q=' + esc(sub.id) + '" style="font-size:.74rem;padding:.2rem .5rem;"><i class="fa-solid fa-file-pdf"></i> View Notes</a>' : '')
        + (sub.hubLinks.qp ? '<a class="btn btn-sm btn-ghost" href="#papers" style="font-size:.74rem;padding:.2rem .5rem;"><i class="fa-solid fa-paste"></i> Question Bank</a>' : '')
        + '<a class="btn btn-sm btn-ghost" href="#search?q=' + encodeURIComponent(sub.name.split(' ')[0]) + '" style="font-size:.74rem;padding:.2rem .5rem;margin-left:auto;"><i class="fa-solid fa-magnifying-glass"></i> Search All</a>'
        + '</div>'
        + '</div>';
    });
    out += '</div>';
  } else if(FOCUS_ACTIVE_TAB === 'strategy'){
    out += '<div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(340px, 1fr));gap:1rem;">';
    (FOCUS_DATA.examStrategy || []).forEach(function(st){
      out += '<div class="tile" style="padding:1.2rem;background:var(--card-bg);border:1px solid var(--border);border-radius:var(--r-lg);">'
        + '<h4 style="font-size:1.05rem;font-weight:700;color:var(--primary);margin-bottom:.8rem;"><i class="fa-solid fa-circle-check" style="margin-right:6px;"></i> ' + esc(st.title) + '</h4>'
        + '<ul style="margin:0;padding-left:1.2rem;font-size:.84rem;color:var(--text-main);line-height:1.55;">';
      st.points.forEach(function(pt){
        out += '<li style="margin-bottom:.5rem;">' + esc(pt) + '</li>';
      });
      out += '</ul></div>';
    });
    out += '</div>';
  } else if(FOCUS_ACTIVE_TAB === 'sprint'){
    out += '<div style="display:flex;flex-direction:column;gap:.9rem;">';
    (FOCUS_DATA.revisionSprint || []).forEach(function(sp, idx){
      out += '<div class="tile" style="padding:1.1rem 1.3rem;background:var(--card-bg);border:1px solid var(--border);border-radius:var(--r-lg);display:flex;gap:1rem;align-items:flex-start;">'
        + '<div style="background:var(--primary);color:var(--on-fill);width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:.9rem;flex-shrink:0;">' + (idx + 1) + '</div>'
        + '<div>'
        + '<h4 style="font-size:1rem;font-weight:700;color:var(--text-heading);margin-bottom:.3rem;">' + esc(sp.phase) + '</h4>'
        + '<p style="font-size:.85rem;color:var(--text-muted);line-height:1.45;margin:0;">' + esc(sp.focus) + '</p>'
        + '</div>'
        + '</div>';
    });
    out += '</div>';
  }

  container.innerHTML = out;
  container.querySelectorAll('[data-focus-tab]').forEach(function(btn){
    btn.addEventListener('click', function(){
      FOCUS_ACTIVE_TAB = btn.dataset.focusTab;
      renderFocusView(container);
    });
  });
}


/* ---- v20: Active Recall Flashcards in Quiz Me ---- */
var FLASHCARDS = [];
function getFlashcardLibrary(){var cards=store.get('lfhs.flashcards',[]);return Array.isArray(cards)?cards:[]}
function dueFlashcardReviews(){return getFlashcardLibrary().filter(function(c){return c&&Number(c.dueAt)<=Date.now()}).sort(function(a,b){return Number(a.dueAt)-Number(b.dueAt)})}
function flashcardId(c,cls,subj,topic){
  var s=String(cls)+'|'+String(subj).toLowerCase()+'|'+String(topic).toLowerCase().trim()+'|'+String(c.q).toLowerCase().replace(/\s+/g,' ').trim();
  var h1=2166136261,h2=2246822519;for(var i=0;i<s.length;i++){h1=Math.imul(h1^s.charCodeAt(i),16777619);h2=Math.imul(h2^s.charCodeAt(i),3266489917)}
  return 'fc'+(h1>>>0).toString(36)+(h2>>>0).toString(36);
}
function storeGeneratedFlashcards(cards,cls,subj,topic){
  var lib=getFlashcardLibrary(),now=Date.now(),session=[];
  cards.forEach(function(c){
    var id=flashcardId(c,cls,subj,topic),existing=lib.find(function(x){return x.id===id});
    var saved=existing?Object.assign({},existing,{q:c.q,a:c.a,subj:subj,topic:topic,updatedAt:now,gen:c.gen===true?true:undefined}):{id:id,cls:cls,subj:subj,topic:topic,q:c.q,a:c.a,dueAt:now,intervalDays:0,reps:0,lastReviewed:0,updatedAt:now,gen:c.gen===true?true:undefined};
    if(existing)lib[lib.indexOf(existing)]=saved;else lib.push(saved);
    session.push({id:id,cls:cls,subj:subj,topic:topic,q:c.q,a:c.a,gen:c.gen===true});
  });
  lib.sort(function(a,b){return Number(a.updatedAt||0)-Number(b.updatedAt||0)});
  lib=lib.slice(-30);store.set('lfhs.flashcards',lib);
  return session.filter(function(c){return lib.some(function(x){return x.id===c.id})});
}
function scheduleFlashcardRating(id,mastered,now){
  now=Number(now)||Date.now();var lib=getFlashcardLibrary(),saved=lib.find(function(x){return x.id===id});if(!saved)return null;
  if(mastered){saved.reps=Math.min(100,(Number(saved.reps)||0)+1);saved.intervalDays=[1,3,7,14,30][Math.min(saved.reps-1,4)];}
  else{saved.reps=0;saved.intervalDays=1;}
  saved.lastReviewed=now;saved.dueAt=now+saved.intervalDays*86400000;saved.updatedAt=now;store.set('lfhs.flashcards',lib);return saved;
}
function launchDueReview(){
  var cards=FC.pendingReview;if(!cards||!cards.length)return;FC.pendingReview=null;
  FC.active=true;FC.sessionType='review';FLASHCARDS=cards.slice(0,10).map(function(c){return {id:c.id,cls:c.cls,subj:c.subj,topic:c.topic,q:c.q,a:c.a}});
  FC.idx=0;FC.flipped=false;FC.mastered=0;FC.review=0;FC.cls='8–10';FC.subj='Mixed subjects';FC.topic='Scheduled review';
  var first=FLASHCARDS[0];QZ.cls=first.cls;QZ.subj=first.subj;QZ.n=FLASHCARDS.length===10?10:5;
  $('quizSubj').value=QZ_SUBJECTS.indexOf(first.subj)!==-1?first.subj:QZ_SUBJECTS[0];$('quizTopic').value=first.topic||'';
  $('quizModeCards').classList.add('active');$('quizModeMcq').classList.remove('active');$('quizModeCards').setAttribute('aria-pressed','true');$('quizModeMcq').setAttribute('aria-pressed','false');
  $('quizForm').style.display='block';$('quizOut').style.display='none';$('quizHistory').style.display='none';$('flashcardWrap').hidden=false;$('flashcardWrap').innerHTML='';
  $('quizStart').innerHTML='<i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Generate flashcards';paintQuiz();renderFlashcardUI();
}

var FC = {
  active: false,
  idx: 0,
  flipped: false,
  mastered: 0,
  review: 0,
  cls: '10',
  subj: '',
  topic: '',
  sessionType: 'generated',
  pendingReview: null
};

function initFlashcards(){
  var mcqBtn = $('quizModeMcq');
  var cardBtn = $('quizModeCards');
  var form = $('quizForm');
  var out = $('quizOut');
  var wrap = $('flashcardWrap');
  if(!mcqBtn || !cardBtn || !wrap) return;

  wrap.addEventListener('click', function(e){
    if(e.target.closest('[data-fc-restart]')){
      FC.idx=0;FC.mastered=0;FC.review=0;renderFlashcardUI();return;
    }
    var rate=e.target.closest('[data-fc-rate]');
    if(rate){recordFlashcard(rate.dataset.fcRate==='1');return}
    if(e.target.closest('[data-fc-flip]')){flipFlashcard();return}
  });

  document.addEventListener('keydown', function(e){
    if(!FC.active) return;
    var cardFocus=e.target&&e.target.closest?e.target.closest('.flashcard-container'):null;
    if(!cardFocus||!wrap.contains(cardFocus)) return;
    if(e.code === 'Space' || e.code === 'Enter'){
      e.preventDefault();
      flipFlashcard();
    } else if(e.code === 'ArrowLeft'){
      e.preventDefault();
      recordFlashcard(false);
    } else if(e.code === 'ArrowRight'){
      e.preventDefault();
      recordFlashcard(true);
    }
  });
}

function renderFlashcardUI(){
  var wrap = $('flashcardWrap');
  if(!wrap) return;
  var list = FLASHCARDS;
  if(FC.idx >= list.length){
    wrap.innerHTML = '<div class="empty" style="max-width:500px;margin:2rem auto;text-align:center;">'
      + '<i class="fa-solid fa-trophy" style="font-size:2.5rem;color:var(--primary);margin-bottom:.5rem;"></i>'
      + '<h3>Flashcard Session Completed!</h3><p style="color:var(--text-muted);font-size:.85rem;">Class ' + esc(FC.cls) + ' · ' + esc(FC.subj) + ' · ' + esc(FC.topic) + '</p>'
      + '<p style="color:var(--text-muted);font-size:.9rem;">Mastered: <b style="color:var(--success);">' + FC.mastered + '</b> · Needs Review: <b style="color:var(--danger);">' + FC.review + '</b></p>'
      + '<button class="btn btn-primary" type="button" data-fc-restart><i class="fa-solid fa-rotate-left"></i> Practice Again</button>'
      + '</div>';
    return;
  }
  var c = list[FC.idx];
  var cardHtml = '<div style="max-width:580px;margin:0 auto;">'
    + '<p class="section-note" style="margin:0 0 .75rem;">AI-generated flashcards. Check important answers against your textbook.</p>'
    + '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.35rem .8rem;margin-bottom:.5rem;font-size:.82rem;color:var(--text-muted);">'
    + '<span>Class ' + esc(FC.cls) + ' · ' + esc(FC.subj) + ' · ' + esc(FC.topic) + '</span>'
    + '<span>Card ' + (FC.idx + 1) + ' of ' + list.length + '</span>'
    + '<span>Mastered: <b style="color:var(--success);">' + FC.mastered + '</b> · Review: <b style="color:var(--danger);">' + FC.review + '</b></span>'
    + '</div>'
    + '<div class="flashcard-container" data-fc-flip="1" role="button" tabindex="0" aria-pressed="' + String(FC.flipped) + '" aria-label="Flashcard. Tap or press Space or Enter to flip">'
    + '<div class="flashcard' + (FC.flipped ? ' flipped' : '') + '" id="fcCard">'
    + '<div class="flashcard-face flashcard-front">'
    + '<div class="flashcard-kicker"><span>' + esc(c.subj.toUpperCase()) + '</span><span>Tap to flip <i class="fa-solid fa-rotate" aria-hidden="true"></i></span></div>'
    + (c.gen ? '<span class="gen-tag" title="Not taken from your textbooks">general answer*</span>' : '')
    + '<div class="flashcard-body">' + esc(c.q) + '</div>'
    + '<div class="flashcard-hint"><i class="fa-regular fa-hand-pointer"></i> Tap card or press Space or Enter to reveal the answer</div>'
    + '</div>'
    + '<div class="flashcard-face flashcard-back">'
    + '<div class="flashcard-kicker"><span>ANSWER</span><span>' + esc(c.subj.toUpperCase()) + '</span></div>'
    + '<div class="flashcard-body" style="font-size:1rem;font-weight:500;text-align:left;white-space:pre-line;">' + esc(c.a) + '</div>'
    + '<div class="flashcard-hint">Rate your recall below:</div>'
    + '</div>'
    + '</div>'
    + '</div>'
    + '<div class="flashcard-actions">'
    + '<button class="btn btn-outline btn-sm" type="button" data-fc-rate="0" style="color:#e02424;border-color:#e02424;"><i class="fa-solid fa-rotate-left"></i> Needs Review (←)</button>'
    + '<button class="btn btn-primary btn-sm" type="button" data-fc-rate="1" style="background:#1b8738;border-color:#1b8738;"><i class="fa-solid fa-check"></i> Mastered (→)</button>'
    + '</div>'
    + '<button class="btn btn-ghost btn-sm answer-report" type="button" data-report-card="'+FC.idx+'"><i class="fa-regular fa-flag" aria-hidden="true"></i> Flag a problem with this answer</button>'
    + '</div>';
  wrap.innerHTML = cardHtml;
}

function flipFlashcard(){
  FC.flipped = !FC.flipped;
  var card = $('fcCard');
  if(card) card.classList.toggle('flipped', FC.flipped);
  var focusCard=document.querySelector('.flashcard-container');
  if(focusCard){focusCard.setAttribute('aria-pressed',String(FC.flipped));focusCard.setAttribute('aria-label',FC.flipped?'Flashcard answer. Tap or press Space or Enter to return to the question.':'Flashcard question. Tap or press Space or Enter to reveal the answer.')}
  haptic();
}

function recordFlashcard(mastered){
  var card=FLASHCARDS[FC.idx];
  if(card&&card.id)scheduleFlashcardRating(card.id,mastered);
  if(mastered) FC.mastered++;
  else FC.review++;
  FC.idx++;
  FC.flipped = false;
  renderFlashcardUI();
  renderStudyShortcuts();
  haptic();
}

