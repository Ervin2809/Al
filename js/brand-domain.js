(() => {
  const host = location.hostname.toLowerCase();
  const isAl = host === 'al-store.biz.id' || host.endsWith('.al-store.biz.id');
  const brand = isAl ? 'AL-STORE' : 'ALXITTER';
  const oldHost = isAl ? 'alxitter.web.id' : 'al-store.biz.id';
  const replace = value => String(value).replace(/ALXITTER|AL-STORE/gi, brand).replace(new RegExp(oldHost.replace(/\./g, '\\.'), 'gi'), host);
  const scan = root => {
    if (root.nodeType === Node.TEXT_NODE) {
      if (!['SCRIPT','STYLE'].includes(root.parentElement?.tagName)) { const next = replace(root.nodeValue); if (next !== root.nodeValue) root.nodeValue = next; }
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root !== document) return;
    if (root.nodeType === Node.ELEMENT_NODE) {
      ['alt','title','aria-label','content','href','src'].forEach(attr => {
        if (root.hasAttribute(attr)) root.setAttribute(attr, replace(root.getAttribute(attr)));
      });
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(scan);
    root.querySelectorAll?.('*').forEach(el => {
      ['alt','title','aria-label','content','href','src'].forEach(attr => {
        if (el.hasAttribute(attr)) el.setAttribute(attr, replace(el.getAttribute(attr)));
      });
    });
  };
  document.title = replace(document.title);
  scan(document);
  new MutationObserver(records => records.forEach(record => {
    record.addedNodes.forEach(scan);
    if (record.type === 'characterData') scan(record.target);
  })).observe(document.documentElement, {subtree:true,childList:true,characterData:true});
  document.documentElement.dataset.domainBrand = brand;
})();


// Pop up kerja sama AlSTORE x ALXITTER
(() => {
  const s = document.createElement('script');
  s.src = '/js/popup-kerjasama.js?v=1';
  document.body.appendChild(s);
})();