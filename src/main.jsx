import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, ChevronDown, Globe2 } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Button, DetailDialog, Dialog, DialogTrigger, Separator, ToggleGroup, ToggleGroupItem } from './components/ui.jsx';
import { baseURL, cssNumber, elementProps, kinds, loadContent, localized, newProjectLayout, previewMode, publicItems, safeURL, sections, siteVariables, validColor } from './shared.js';
import './fonts.js';
import './site.css';

const markPath = 'M50 2 82 57H68L50 26 23 73h54l-4-7h14l11 19H2z';
const languages = {
  en: { label:'English', tag:'en' },
  zh: { label:'繁體中文', tag:'zh-Hant' },
  zhHans: { label:'简体中文', tag:'zh-Hans' },
};
const dictionary = {
  en: { all:'All', publication:'Publications', exhibition:'Exhibitions', talk:'Talks', workshop:'Workshops', award:'Awards', other:'Other', work:'Explore work', orcid:'ORCID profile', archive:'CityUHK records', back:'Back to top', close:'Close project', workPdf:'Portfolio PDF', cvPdf:'CV PDF', sample:'Sample project', artNote:'Concept image generated as a placeholder.', experience:'Experience', education:'Education', project:'Projects', showAll:'Show all', showLess:'Show fewer', tags:'Tags', role:'Role', contact:'Contact', noCredits:'There are no records in this category.', noWork:'No published projects yet.', skip:'Skip to content', view:'Open project', cv:'View CV', links:'Sources', empty:'No entries yet', home:'Home', language:'Language', navigation:'Main navigation', pageTitle:'Portfolio & CV' },
  zh: { all:'全部', publication:'論文', exhibition:'展覽', talk:'講座', workshop:'工作坊', award:'獎項', other:'其他', work:'瀏覽作品', orcid:'ORCID 檔案', archive:'城大成果', back:'返回頂部', close:'關閉作品', workPdf:'作品集 PDF', cvPdf:'履歷 PDF', sample:'作品示例', artNote:'此圖為生成的示例圖。', experience:'工作經歷', education:'教育經歷', project:'項目經歷', showAll:'顯示全部', showLess:'收起', tags:'標籤', role:'參與角色', contact:'聯絡', noCredits:'此分類暫無記錄。', noWork:'暫無已發佈作品。', skip:'跳至主要內容', view:'打開作品', cv:'查看履歷', links:'來源', empty:'暫無條目', home:'首頁', language:'語言', navigation:'主要導覽', pageTitle:'作品集與履歷' },
  zhHans: { all:'全部', publication:'论文', exhibition:'展览', talk:'讲座', workshop:'工作坊', award:'奖项', other:'其他', work:'浏览作品', orcid:'ORCID 档案', archive:'城大成果', back:'返回顶部', close:'关闭作品', workPdf:'作品集 PDF', cvPdf:'简历 PDF', sample:'作品示例', artNote:'此图为生成的示例图。', experience:'工作经历', education:'教育经历', project:'项目经历', showAll:'显示全部', showLess:'收起', tags:'标签', role:'参与角色', contact:'联系', noCredits:'此分类暂无记录。', noWork:'暂无已发布作品。', skip:'跳至主要内容', view:'打开作品', cv:'查看简历', links:'来源', empty:'暂无条目', home:'首页', language:'语言', navigation:'主要导航', pageTitle:'作品集与简历' },
};

function External({ href, children, ...props }) {
  const url = safeURL(href);
  if (!url) return null;
  const external = !url.startsWith('mailto:');
  return <a href={url} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined} {...props}>{children}</a>;
}

function DocumentLink({ href, children, title }) {
  const url = safeURL(href, 'document');
  if (!url) return null;
  return <Button asChild className="line-button"><a href={url} download={url.startsWith('data:') ? title : undefined} target={url.startsWith('data:') ? undefined : '_blank'} rel="noopener noreferrer">{children}<ArrowUpRight size={15} /></a></Button>;
}

function Mark({ art = false }) {
  return <svg viewBox="0 0 100 90" focusable="false" aria-hidden="true" className={art ? 'mark-svg' : 'brand-mark'}><path d={markPath} /></svg>;
}

function HeroArt({ edit, motion }) {
  const panel = useRef(null);
  const art = useRef(null);
  useEffect(() => {
    const query = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    if (!motion || previewMode || !query.matches) return;
    const node = panel.current;
    let disposed = false;
    let cleanup;
    import('gsap').then(({ gsap }) => {
      if (disposed) return;
      const context = gsap.context(() => {
        const moveX = gsap.quickTo(art.current, 'x', { duration:.65, ease:'power3.out' });
        const moveY = gsap.quickTo(art.current, 'y', { duration:.65, ease:'power3.out' });
        gsap.from(art.current, { opacity:.3, y:9, duration:.65, ease:'power2.out', clearProps:'opacity', immediateRender:false });
        const move = (event) => {
          const rect = node.getBoundingClientRect();
          moveX(((event.clientX - rect.left) / rect.width - .5) * 15);
          moveY(((event.clientY - rect.top) / rect.height - .5) * 12);
        };
        const leave = () => { moveX(0); moveY(0); };
        node.addEventListener('pointermove', move);
        node.addEventListener('pointerleave', leave);
        return () => {
          node.removeEventListener('pointermove', move);
          node.removeEventListener('pointerleave', leave);
        };
      }, node);
      cleanup = () => context.revert();
    }).catch(() => {});
    return () => { disposed = true; cleanup?.(); };
  }, [motion]);
  return <div className="hero-art" ref={panel} {...edit('heroMark')}>
    <span className="corner corner-tl" /><span className="corner corner-tr" /><span className="corner corner-bl" /><span className="corner corner-br" />
    <div ref={art} className="mark-layers"><div className="mark-shadow one"><Mark art /></div><div className="mark-shadow two"><Mark art /></div><div className="mark-main"><Mark art /></div></div>
  </div>;
}

function Tags({ ids, data, lang }) {
  const tags = (data.tags ?? []).filter(({ id }) => ids?.includes(id));
  return tags.length ? <ul className="record-tags">{tags.map((tag) => <li key={tag.id}>{localized(tag.title,lang)}</li>)}</ul> : null;
}

function Project({ item, data, lang, t }) {
  const l = (field) => localized(item[field], lang);
  const [open, setOpen] = useState(false);
  const layout = { ...newProjectLayout(), ...item.layout };
  const edit = (part) => elementProps(`projects.${item.id}.${part}`, data);
  const imageProps = edit('image');
  const titleProps = edit('title');
  const image = safeURL(item.image, 'image');
  const details = [l('category'), item.year].filter(Boolean).join(' / ');
  const title = l('title') || t.empty;
  const ratio = ['3:2','4:3','1:1','16:9','3:4'].includes(layout.ratio) ? layout.ratio.replace(':',' / ') : '3 / 2';
  return <Dialog open={open} onOpenChange={setOpen}>
    <article className={`project ${layout.order === 'title-first' ? 'title-first' : ''} ${layout.span === 'full' ? 'project-wide' : ''}`} {...edit('row')}>
      <DialogTrigger asChild>
        <button className="project-trigger" type="button" aria-label={`${t.view} · ${title}`}>
          <div className="project-frame" {...imageProps} style={{
            '--image-width': `${cssNumber(layout.width,30,100) ?? 100}%`,
            '--image-x': `${cssNumber(layout.x,0,100) ?? 50}%`, '--image-y': `${cssNumber(layout.y,0,100) ?? 50}%`,
            '--image-fit': layout.fit === 'contain' ? 'contain' : 'cover',
            '--image-zoom': (cssNumber(layout.zoom,100,180) ?? 100) / 100, '--image-ratio': ratio,
            justifySelf: ['start','center','end'].includes(layout.align) ? layout.align : 'start', ...imageProps.style,
          }}>
            {image ? <img src={image} alt={l('alt')} decoding="async" /> : <div className="empty-image" aria-hidden="true"><Mark art /></div>}
            {item.placeholder && <span className="sample-label mono">{t.sample}</span>}
          </div>
          <div className="project-caption" {...edit('meta')} style={{ textAlign:layout.titleAlign, ...edit('meta').style }}>
            <div><div className="mono project-meta">{details}</div><h3 {...titleProps} style={{ '--project-title-size': cssNumber(layout.titleSize,14,90) ? `${layout.titleSize}px` : undefined, '--project-title-color':validColor(layout.titleColor), ...titleProps.style }}>{title}</h3><Tags ids={item.tagIds} data={data} lang={lang} /></div>
            <span className="project-arrow"><ArrowUpRight size={19} aria-hidden="true" /></span>
          </div>
        </button>
      </DialogTrigger>
    </article>
    <DetailDialog title={title} description={l('summary')} closeText={t.close}>
      {(details || l('role')) && <p className="mono detail-meta">{[details, l('role') && `${t.role} · ${l('role')}`].filter(Boolean).join('   /   ')}</p>}
      {image && <figure><img src={image} alt={l('alt')} />{item.placeholder && <figcaption>{t.artNote}</figcaption>}</figure>}
      {item.gallery?.map((path, index) => safeURL(path, 'image') && <figure key={`${index}-${path.slice(-22)}`}><img loading="lazy" src={safeURL(path, 'image')} alt={`${title} · ${index + 1}`} /></figure>)}
      <External href={item.url} className="inline-link">{t.links} <ArrowUpRight size={15} /></External>
    </DetailDialog>
  </Dialog>;
}

function Site({ data, interactive }) {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem('lbw.lang');
      return Object.hasOwn(languages, saved) ? saved : 'en';
    } catch { return 'en'; }
  });
  const [filter, setFilter] = useState('all');
  const [workFilter, setWorkFilter] = useState('all');
  const [showWork, setShowWork] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  const [selected, setSelected] = useState('');
  const t = dictionary[lang];
  const copy = (key) => localized(data.text[key], lang);
  const edit = (key) => elementProps(key, data);
  const nav = [['work','navWork'],['cv','navCv'],['credits','navCredits']];
  const credits = publicItems(data.credits);
  const archive = publicItems(data.archive);
  const actualSections = [...new Set([...data.sections, ...sections].filter((id) => sections.includes(id)))];
  const categories = kinds.filter((kind) => credits.some((item) => item.kind === kind));
  const filtered = credits.filter((item) => !categories.includes(filter) || item.kind === filter);
  const projects = publicItems(data.projects);
  const usedTags = (data.tags ?? []).filter((tag) => projects.some((item) => item.tagIds?.includes(tag.id)));
  const activeWork = usedTags.some((tag) => tag.id === workFilter) ? workFilter : 'all';
  const matchingProjects = projects.filter((item) => activeWork === 'all' || item.tagIds?.includes(activeWork));
  const workLimit = cssNumber(data.theme.workLimit,0,250) || matchingProjects.length;
  const creditLimit = cssNumber(data.theme.creditLimit,0,250) || filtered.length;
  const secondLang = lang === 'en' ? 'zh' : 'en';
  const secondName = localized(data.text.name,secondLang);

  const pageTitle = `${copy('name')} — ${t.pageTitle}`;
  useEffect(() => {
    document.documentElement.lang = languages[lang].tag;
    document.title = pageTitle;
  }, [lang, pageTitle]);
  useEffect(() => {
    if (previewMode) return;
    const sync = () => setSelected(location.hash.slice(1));
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    if (!previewMode) return;
    const focus = (event) => {
      if (event.source !== parent || event.origin !== location.origin || event.data?.type !== 'lbw-focus') return;
      setSelected(event.data.key);
      document.querySelector(`[data-edit-key="${CSS.escape(event.data.key)}"]`)?.scrollIntoView({ block: 'center', behavior:'instant' });
    };
    window.addEventListener('message', focus);
    return () => window.removeEventListener('message', focus);
  }, []);
  const selectElement = (event) => {
    if (!previewMode || interactive || event.target.closest('.language-picker')) return;
    const key = event.target.closest('[data-edit-key]')?.dataset.editKey;
    if (!key) return;
    event.preventDefault();
    event.stopPropagation();
    setSelected(key);
    parent.postMessage({ type:'lbw-select', key }, location.origin);
  };
  const changeLang = (value) => {
    setLang(value);
    if (!previewMode) {
      try { localStorage.setItem('lbw.lang', value); } catch { /* storage disabled */ }
    }
  };

  const content = {
    work:<section className="section section-work" id="work" {...edit('workSection')}>
      <div className="section-heading"><h2 {...edit('workHeading')}>{copy('work')}</h2><DocumentLink href={data.links.portfolioPdf} title="Portfolio.pdf">{t.workPdf}</DocumentLink></div>
      {usedTags.length > 0 && <ToggleGroup className="credit-filters" type="single" value={activeWork} onValueChange={(value) => { if (value) { setWorkFilter(value); setShowWork(false); } }} aria-label={t.tags} {...edit('workFilter')}>
        <ToggleGroupItem className="filter" value="all">{t.all}</ToggleGroupItem>
        {usedTags.map((tag) => <ToggleGroupItem key={tag.id} className="filter" value={tag.id}>{localized(tag.title,lang)}</ToggleGroupItem>)}
      </ToggleGroup>}
      <div className={`projects projects-${data.theme.columns === 'equal' ? 'equal' : 'asymmetric'}`} {...edit('workGrid')}>
        {(showWork ? matchingProjects : matchingProjects.slice(0,workLimit)).map((item) => <Project key={item.id} item={item} data={data} lang={lang} t={t} />)}
        {!matchingProjects.length && <p>{t.noWork}</p>}
      </div>
      {matchingProjects.length > workLimit && <Button className="line-button expand-button" onClick={() => setShowWork(!showWork)}>{showWork ? t.showLess : `${t.showAll} (${matchingProjects.length})`}</Button>}
    </section>,
    cv:<section className="section section-cv" id="cv" {...edit('cvSection')}>
      <div className="section-heading"><h2 {...edit('cvHeading')}>{copy('cv')}</h2><DocumentLink href={data.links.cvPdf} title="CV.pdf">{t.cvPdf}</DocumentLink></div>
      <div className="timeline" {...edit('cvList')}>
        {['experience','education','project'].map((kind) => {
          const rows = publicItems(data.timeline).filter((item) => item.kind === kind);
          if (!rows.length) return null;
          return <div className="timeline-block" key={kind}><h3 className="mono timeline-label">{t[kind]}</h3><div>
            {rows.map((item) => <div className="timeline-row" key={item.id} {...edit(`timeline.${item.id}.row`)}>
              <div className="mono record-year">{item.date}</div>
              <div><h4 {...edit(`timeline.${item.id}.title`)}>{localized(item.title,lang)}</h4><p>{localized(item.place,lang)}</p>{localized(item.description,lang) && <p className="record-note">{localized(item.description,lang)}</p>}<Tags ids={item.tagIds} data={data} lang={lang} /></div>
              <External href={item.url} className="icon-link" aria-label={localized(item.place,lang)}><ArrowUpRight size={19} /></External>
            </div>)}
          </div></div>;
        })}
      </div>
    </section>,
    credits:<section className="section section-credits" id="credits" {...edit('creditsSection')}>
      <div className="section-heading"><h2 {...edit('creditsHeading')}>{copy('credits')}</h2><External href={data.links.orcid} className="inline-link orcid-section">ORCID <ArrowUpRight size={16}/></External></div>
      <ToggleGroup className="credit-filters" type="single" value={categories.includes(filter) ? filter : 'all'} onValueChange={(value) => { if (value) { setFilter(value); setShowCredits(false); } }} aria-label={copy('credits')} {...edit('creditsFilter')}>
        {['all', ...categories].map((key) => <ToggleGroupItem className="filter" value={key} key={key}>{t[key]}</ToggleGroupItem>)}
      </ToggleGroup>
      <div className="credit-list" {...edit('creditsList')} aria-live="polite">
        {(showCredits ? filtered : filtered.slice(0,creditLimit)).map((item) => <article className="credit-row" key={item.id} {...edit(`credits.${item.id}.row`)}>
          <div className="record-year mono">{item.year}</div>
          <div><h3 {...edit(`credits.${item.id}.title`)}>{localized(item.title,lang)}</h3><p>{[localized(item.venue,lang),localized(item.role,lang)].filter(Boolean).join(' · ')}</p><Tags ids={item.tagIds} data={data} lang={lang} /></div>
          <External href={item.url || item.sources?.[0]?.url} className="icon-link" aria-label={`${t.links} · ${localized(item.title,lang)}`}><ArrowUpRight size={19} /></External>
        </article>)}
        {!filtered.length && <p>{t.noCredits}</p>}
      </div>
      {filtered.length > creditLimit && <Button className="line-button expand-button" onClick={() => setShowCredits(!showCredits)}>{showCredits ? t.showLess : `${t.showAll} (${filtered.length})`}</Button>}
    </section>,
    archive:<section className="section section-archive" id="archive" {...edit('archiveSection')}>
      <div className="section-heading"><h2 {...edit('archiveHeading')}>{copy('archive')}</h2></div>
      <p className="archive-intro" {...edit('archiveIntro')}>{copy('archiveIntro')}</p>
      <div className="archive-list" {...edit('archiveList')}>
        {archive.map((item) => <article className="archive-row" key={item.id} {...edit(`archive.${item.id}.row`)}>
          <div><h3 {...edit(`archive.${item.id}.title`)}>{localized(item.title,lang)}</h3><p>{localized(item.detail,lang)}</p><Tags ids={item.tagIds} data={data} lang={lang} /></div>
          <External href={item.url} className="icon-link" aria-label={localized(item.title,lang)}><ArrowUpRight size={19} /></External>
        </article>)}
        {credits.some((c) => c.cityu) && <Accordion type="single" collapsible className="source-accordion">
          <AccordionItem value="cityu">
            <AccordionTrigger>{t.archive}</AccordionTrigger>
            <AccordionContent><ul>{credits.filter((item) => item.cityu).map((item) => <li key={item.id}><External href={item.sources?.find((source) => source.label === 'CityUHK Scholars')?.url || item.url}>{localized(item.title,lang)} <ArrowUpRight size={14} /></External></li>)}</ul></AccordionContent>
          </AccordionItem>
        </Accordion>}
      </div>
    </section>,
  };

  return <div className={`site ${previewMode ? 'editing' : ''} ${data.theme.motion === false ? 'motion-off' : ''}`} style={siteVariables(data.theme)} data-selected-edit-key={selected || undefined} onClickCapture={selectElement}>
    {previewMode && selected && /^[\w.-]+$/.test(selected) && <style>{`.editing [data-edit-key="${selected}"]{outline:2px solid var(--accent);outline-offset:2px}`}</style>}
    <a className="skip" href="#main">{t.skip}</a>
    <header className="topbar" id="top">
      <div className="site-width header-inner">
        <a className="brand" href="#top" aria-label={t.home} {...edit('brand')}><Mark /><span>{copy('name')}</span></a>
        <nav className="primary-nav" aria-label={t.navigation} {...edit('nav')}>
          {nav.map(([id,label]) => <a key={id} href={`#${id}`} aria-current={selected === id ? 'location' : undefined}>{copy(label)}</a>)}
        </nav>
        <div className="language-picker" {...edit('language')}>
          <Globe2 size={14} aria-hidden="true" />
          <select aria-label={t.language} value={lang} onChange={(event) => changeLang(event.target.value)}>
            {Object.entries(languages).map(([value,language]) => <option key={value} value={value} lang={language.tag}>{language.label}</option>)}
          </select>
          <ChevronDown size={13} aria-hidden="true" />
        </div>
      </div>
    </header>
    <main className="site-width" id="main">
      <section className="hero" aria-labelledby="hero-name" {...edit('hero')}>
        <div className="hero-copy">
          <p className="hero-label mono" {...edit('heroLabel')}><span aria-hidden="true" />{copy('descriptor')}</p>
          <h1 id="hero-name" {...edit('heroName')}>{copy('name')}</h1>
          <p className={`hero-second-name ${secondLang === 'en' ? 'latin' : ''}`} lang={languages[secondLang].tag} {...edit('heroChinese')}>{secondName}</p>
          <p className="hero-intro" {...edit('heroIntro')}>{copy('intro')}</p>
          <div className="hero-actions" {...edit('heroActions')}>
            <Button asChild className="solid-button"><a href="#work">{t.work}<ArrowDown size={16} aria-hidden="true" /></a></Button>
            <External href={data.links.orcid} className="orcid-link">ORCID <ArrowUpRight size={15} aria-hidden="true" /></External>
          </div>
        </div>
        <HeroArt edit={edit} motion={data.theme.motion !== false} />
      </section>
      <Separator className="hero-rule" />
      {actualSections.map((id) => <React.Fragment key={id}>{content[id]}</React.Fragment>)}
    </main>
    <footer className="footer" {...edit('footer')}>
      <div className="site-width footer-inner">
        <div><Mark /><span>{copy('footer')}</span></div>
        <div>
          <External href={data.links.contact}>{t.contact}<ArrowRight size={15}/></External>
          <External href={data.links.orcid}>ORCID<ArrowUpRight size={15}/></External>
          <a href="#top">{t.back}<ArrowUp size={15}/></a>
        </div>
      </div>
    </footer>
  </div>;
}

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [interactive, setInteractive] = useState(false);
  useEffect(() => {
    let hasPreview = false;
    const receive = (event) => {
      if (previewMode && event.origin === location.origin && event.source === parent && event.data?.type === 'lbw-preview') {
        hasPreview = true;
        setData(event.data.data);
        setInteractive(Boolean(event.data.interactive));
        setError('');
      }
    };
    if (previewMode) {
      window.addEventListener('message', receive);
      parent.postMessage({ type:'lbw-ready' }, location.origin);
    }
    loadContent().then((initial) => { if (!hasPreview) setData(initial); }).catch(() => { if (!hasPreview) setError('The portfolio could not load. / 無法載入作品集。'); });
    return () => window.removeEventListener('message', receive);
  }, []);
  if (error) return <main className="loading"><p>{error}</p><a href={baseURL.href}><ArrowLeft size={16} /> Reload / 重新載入</a></main>;
  return data ? <Site data={data} interactive={interactive} /> : <p className="loading" role="status">Loading portfolio…</p>;
}

createRoot(document.querySelector('#root')).render(<App />);
