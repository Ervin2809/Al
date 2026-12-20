(() => {
  const host = location.hostname.toLowerCase();
  const isAl = host === 'al-store.biz.id' || host.endsWith('.al-store.biz.id');
  const brand = isAl ? 'AL-STORE' : 'ALXITTER';
  const oldHost = isAl ? 'alxitter.web.id' : 'al-store.biz.id';
  const replace = value => String(value).replace(/ALXITTER|AL-STORE/gi, brand).replace(new RegExp(oldHost.replace(/\./g, '\\.'), 'gi'), host);
  const brandLogo = img => {
    if (!img.matches?.('img.brand-img,#akun h1 img')) return;
    img.style.display = 'none';
    if (img.nextElementSibling?.classList.contains('domain-brand-word')) return;
    const label = document.createElement('span');
    label.className = 'domain-brand-word';
    label.textContent = brand;
    label.style.cssText = 'display:inline-block;font:700 25px Inter,Arial,sans-serif;letter-spacing:-1px;color:inherit;white-space:nowrap';
    img.after(label);
  };
  const scan = root => {
    if (root.nodeType === Node.TEXT_NODE) {
      if (!['SCRIPT','STYLE'].includes(root.parentElement?.tagName)) root.nodeValue = replace(root.nodeValue);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root !== document) return;
    if (root.nodeType === Node.ELEMENT_NODE) {
      ['alt','title','aria-label','content','href','src'].forEach(attr => {
        if (root.hasAttribute(attr)) root.setAttribute(attr, replace(root.getAttribute(attr)));
      });
      brandLogo(root);
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(scan);
    root.querySelectorAll?.('*').forEach(el => {
      ['alt','title','aria-label','content','href','src'].forEach(attr => {
        if (el.hasAttribute(attr)) el.setAttribute(attr, replace(el.getAttribute(attr)));
      });
      brandLogo(el);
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