// Wanted sections may be nested inside a wrapper section whose own heading is not wanted (the live page wraps them in
// "team-section"). Removing non-matching sections one by one would delete the wrapper together with every wanted
// section, so pick the matching sections first and rebuild the document from them in page order.
export function pickSections(root: HTMLElement, headings: Set<string>): HTMLElement[] {
  const headingOf = (section: Element) => section.querySelector(':scope > h2')?.textContent?.trim() || '';
  const wanted = Array.from(root.querySelectorAll<HTMLElement>('section')).filter(section => headings.has(headingOf(section)));
  return wanted.filter(section => !wanted.some(other => other !== section && other.contains(section)));
}

/** The other printout: skills and architecture only. Jobs without them, and the project lists, stay on the resume. */
export function prepareBriefingContent(root: HTMLElement): void {
  root.replaceChildren(...pickSections(root, new Set(['Work Experience', '工作經歷'])));
  root.querySelectorAll('.experience-item').forEach(job => { if (!job.querySelector('.job-tech')) job.remove(); });
  root.querySelectorAll('.project-experience, .job-tech-title').forEach(node => node.remove());
  const heading = root.querySelector('section > h2');
  if (heading) heading.textContent = heading.textContent?.trim() === '工作經歷' ? '技術經驗' : 'Tech Experience';
}

export function prepareResumeContent(source: HTMLElement): HTMLElement {
  const clone = source.cloneNode(true) as HTMLElement;
  const doc = clone.ownerDocument;
  const totals = Array.from(clone.querySelectorAll('.exp-badge')).map(badge => {
    const label = badge.querySelector('.exp-badge-label')?.textContent?.trim();
    const value = badge.querySelector('strong')?.textContent?.trim();
    return label && value ? `${label}: ${value}` : '';
  }).filter(Boolean);
  clone.querySelectorAll('button, script, style, nav, [data-admin-git-commit], .hero-section, .briefing-section, .briefing-inline, .pdf-export-section, .job-tech').forEach(node => node.remove());
  const headings = new Set(['Background', '背景', 'Expertise', '專長', 'Work Experience', '工作經歷', 'Education', '教育']);
  clone.replaceChildren(...pickSections(clone, headings));
  clone.querySelectorAll('details').forEach(details => {
    const article = doc.createElement('article');
    article.className = details.className;
    article.append(...Array.from(details.childNodes));
    const summary = article.querySelector('summary');
    if (summary) {
      const header = doc.createElement('header');
      header.className = summary.className;
      header.append(...Array.from(summary.childNodes));
      summary.replaceWith(header);
    }
    details.replaceWith(article);
  });
  clone.querySelector('.name-section')?.closest('section')?.querySelector('h2')?.remove();
  if (totals.length) {
    const summary = doc.createElement('p');
    summary.className = 'resume-experience-summary';
    summary.textContent = totals.join(' · ');
    clone.querySelector('.name-section')?.after(summary);
  }
  clone.querySelectorAll('[data-copy], [style]').forEach(node => {
    node.removeAttribute('data-copy');
    node.removeAttribute('style');
  });
  clone.className = 'resume-document';
  return clone;
}

export function installResumePrinting(win: Window, doc: Document, css: string): () => void {
  let host: HTMLElement | undefined;
  let pageStyle: HTMLStyleElement | undefined;
  const after = () => {
    host?.remove();
    pageStyle?.remove();
    host = undefined;
    pageStyle = undefined;
    doc.body.classList.remove('resume-printing');
  };
  const before = () => {
    const source = doc.querySelector<HTMLElement>('.about');
    if (!source || host) return;
    host = doc.createElement('div');
    host.className = 'resume-print-host';
    // Shadow styles prevent the site's responsive rules, heading pseudo-elements
    // and !important print declarations from leaking into the paper document.
    const shadow = host.attachShadow({ mode: 'open' });
    const style = doc.createElement('style');
    style.textContent = css;
    shadow.append(style, prepareResumeContent(source));
    pageStyle = doc.createElement('style');
    pageStyle.textContent = '@page { size: A4; margin: 14mm 15mm; } @media print { body.resume-printing > :not(.resume-print-host) { display:none !important; } body.resume-printing > .resume-print-host { display:block !important; } }';
    doc.head.append(pageStyle);
    doc.body.append(host);
    doc.body.classList.add('resume-printing');
  };
  win.addEventListener('beforeprint', before);
  win.addEventListener('afterprint', after);
  return () => {
    after();
    win.removeEventListener('beforeprint', before);
    win.removeEventListener('afterprint', after);
  };
}
