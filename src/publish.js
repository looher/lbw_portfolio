import { checkContent, publicItems } from './shared.js';

const repo = 'looher/lbw_portfolio';
const database = () => new Promise((resolve, reject) => {
  const request = indexedDB.open('lbw-portfolio-editor', 2);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains('drafts')) db.createObjectStore('drafts');
    if (!db.objectStoreNames.contains('credentials')) db.createObjectStore('credentials');
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
  request.onblocked = () => reject(new Error('請先關閉其他舊版編輯器分頁。'));
});

async function storage(storeName, key, mode, value) {
  const db = await database();
  db.onversionchange = () => db.close();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode === 'read' ? 'readonly' : 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = mode === 'read' ? store.get(key) : mode === 'clear' ? store.delete(key) : store.put(value,key);
    transaction.oncomplete = () => { db.close();resolve(request.result); };
    transaction.onabort = transaction.onerror = () => { db.close();reject(transaction.error); };
  });
}

export function draftStorage(mode,value) {
  return storage('drafts',location.pathname,mode,value);
}

export async function hasSavedAuthorization() {
  return Boolean(await storage('credentials',repo,'read'));
}

export async function saveAuthorization(token) {
  const key = await crypto.subtle.generateKey({ name:'AES-GCM',length:256 },false,['encrypt','decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = new TextEncoder().encode(token);
  const cipher = await crypto.subtle.encrypt({ name:'AES-GCM',iv },key,bytes);
  return storage('credentials',repo,'write',{ key,iv,cipher });
}

export async function readAuthorization() {
  const encrypted = await storage('credentials',repo,'read');
  if (!encrypted) return '';
  const { key,iv,cipher } = encrypted;
  const bytes = await crypto.subtle.decrypt({ name:'AES-GCM',iv },key,cipher);
  return new TextDecoder().decode(bytes);
}

export function clearAuthorization() {
  return storage('credentials',repo,'clear');
}

const branch = 'main';
const paths = ['public', 'docs'];
const mediaPattern = /^data:(image\/(?:jpeg|png|webp|avif|gif)|application\/pdf);base64,([a-z0-9+/=]+)$/i;
const extensions = { 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp', 'image/avif':'avif', 'image/gif':'gif', 'application/pdf':'pdf' };

export async function uploadToDraft(file, document = false) {
  if (!file || !(file.type in extensions) || document !== (file.type === 'application/pdf')) throw new Error('請選擇支援的圖片或 PDF 檔案。');
  const limit = document ? 25 : 12;
  if (file.size > limit * 1024 * 1024) throw new Error(`每個檔案最多 ${limit} MB。`);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('無法讀取檔案。'));
    reader.readAsDataURL(file);
  });
}

function github(token) {
  return async (path, method = 'GET', body) => {
    const res = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
      method,
      cache: 'no-store',
      headers: {
        Accept:'application/vnd.github+json', Authorization:`Bearer ${token}`, 'X-GitHub-Api-Version':'2022-11-28',
        'Content-Type':'application/json',
      },
      body: body && JSON.stringify(body),
    });
    const result = await res.json().catch(() => null);
    if (res.status === 401) throw new Error('GitHub 401 · 權杖無效或已過期，請更換。');
    if (res.status === 404 || (res.status === 403 && result?.message?.includes('Resource not accessible'))) {
      throw new Error(`GitHub ${res.status} · 請確認權杖選取 looher/lbw_portfolio，且 Contents 為讀寫。`);
    }
    if (!res.ok || !result) throw new Error(`GitHub ${res.status} · ${result?.message ?? '請求失敗'}`);
    return result;
  };
}

const utf8 = (base64) => new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g,'')), (c) => c.charCodeAt(0)));
const allGroups = ['projects','timeline','credits'];

async function contentAt(request, ref) {
  const json = await request(`contents/docs/content/site.json?ref=${encodeURIComponent(ref)}`);
  if (json.encoding !== 'base64') throw new Error('GitHub 上的內容檔案無法解讀。');
  return checkContent(JSON.parse(utf8(json.content)));
}

export async function remoteContent(token) {
  return contentAt(github(token), branch);
}

export async function verifyAuthorization(token) {
  const request = github(token);
  const entry = await request(`contents/docs/index.html?ref=${branch}`);
  if (entry.encoding !== 'base64' || !entry.content || !entry.sha) {
    throw new Error('無法核對 GitHub 上的網站入口。');
  }
  // Writing the same bytes checks Contents write access without changing the branch.
  const blob = await request('git/blobs','POST',{ content:entry.content.replace(/\s/g,''), encoding:'base64' });
  if (blob.sha !== entry.sha) throw new Error('GitHub 未能確認儲存庫寫入權限。');
}

function withArchiveCompatibility(data) {
  const valid = checkContent(data);
  const content = { ...valid, archive:[], text:{ ...valid.text }, elements:{ ...valid.elements } };
  delete content.text.archive;
  delete content.text.archiveIntro;
  for (const key of Object.keys(content.elements)) {
    if (/^archive(?:\.|Section$|Heading$|Intro$|List$)/.test(key)) delete content.elements[key];
  }
  return content;
}

function sameReleaseData(a, b) {
  const first = withArchiveCompatibility(a);
  const second = withArchiveCompatibility(b);
  delete first.archive;
  delete second.archive;
  return JSON.stringify(first) === JSON.stringify(second);
}

export async function preparePublishing(draft) {
  const content = structuredClone(withArchiveCompatibility(draft));
  allGroups.forEach((group) => { content[group] = publicItems(content[group]); });
  const validTags = new Set((content.tags ?? []).map(({ id }) => id));
  allGroups.forEach((group) => {
    content[group].forEach((item) => {
      if (item.tagIds) item.tagIds = item.tagIds.filter((id) => validTags.has(id));
    });
  });
  const used = new Set(allGroups.flatMap((group) => content[group].flatMap((item) => item.tagIds ?? [])));
  if (content.tags) content.tags = content.tags.filter(({ id }) => used.has(id));
  const publishedIds = new Map(allGroups.map((group) => [group, new Set(content[group].map(({ id }) => id))]));
  for (const key of Object.keys(content.elements)) {
    const [group, id] = key.split('.');
    if (publishedIds.has(group) && !publishedIds.get(group).has(id)) delete content.elements[key];
  }
  const files = new Map();
  const convert = async (value) => {
    const matched = typeof value === 'string' && value.match(mediaPattern);
    if (!matched) return value;
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(matched[2]));
    const hash = [...new Uint8Array(digest)].slice(0,16).map((byte) => byte.toString(16).padStart(2,'0')).join('');
    const name = `media/uploads/${hash}.${extensions[matched[1].toLowerCase()]}`;
    files.set(name, matched[2]);
    return name;
  };
  for (const project of content.projects) {
    project.image = await convert(project.image);
    project.gallery = await Promise.all((project.gallery ?? []).map(convert));
  }
  for (const key of ['cvPdf','portfolioPdf']) content.links[key] = await convert(content.links[key]);
  return { content, files };
}

export async function publish(token, draft, baseline) {
  const request = github(token);
  const head = (await request(`git/ref/heads/${branch}`)).object.sha;
  const latest = await contentAt(request, head);
  if (!sameReleaseData(latest,baseline)) throw new Error('GitHub 內容已有新版本。請先匯出目前草稿，再同步 GitHub，以免覆蓋其他修改。');
  const { content, files } = await preparePublishing(draft);
  if (!files.size && Array.isArray(latest.archive) && !latest.archive.length && sameReleaseData(content,latest)) return { content, unchanged:true };
  const parent = await request(`git/commits/${head}`);
  const blob = (content, encoding = 'utf-8') => request('git/blobs', 'POST', { content, encoding });
  const json = await blob(JSON.stringify(content, null, 2) + '\n');
  const tree = paths.map((path) => ({ path:`${path}/content/site.json`, sha:json.sha, mode:'100644', type:'blob' }));
  for (const [name, base64] of files) {
    const media = await blob(base64,'base64');
    paths.forEach((path) => tree.push({ path:`${path}/${name}`, sha:media.sha, mode:'100644', type:'blob' }));
  }
  const nextTree = await request('git/trees','POST',{ base_tree:parent.tree.sha, tree });
  const commit = await request('git/commits','POST',{ message:'Update portfolio content', tree:nextTree.sha, parents:[head] });
  await request(`git/refs/heads/${branch}`, 'PATCH', { sha:commit.sha, force:false });
  return { content, sha:commit.sha,url:`https://github.com/${repo}/commit/${commit.sha}` };
}
