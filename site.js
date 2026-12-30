// 이 사이트는 설치할 도구가 없습니다. 글은 posts 폴더에 .md 파일 하나를 넣으면 목록에 저절로 나옵니다.
const OWNER = "leegukjin-dot";
const REPO = "leegukjin-dot.github.io";

const NAV = [["index.html", "소개"], ["cv.html", "이력"], ["post.html?p=return-to-farm-17-years", "귀농귀촌 열일곱 해"], ["writing.html", "글"], ["projects.html", "프로젝트"], ["en.html", "EN"]];

function header() {
  const page = location.pathname.split("/").pop() || "index.html";
  const here = page + location.search;
  const onPost = page === "post.html";
  const links = NAV.map(([href, label]) => {
    const on = href === here || href === page || (onPost && href === "writing.html" && !NAV.some(([h]) => h === here));
    return `<a href="${href}"${on ? ' class="on"' : ""}>${label}</a>`;
  }).join("");
  document.body.insertAdjacentHTML("afterbegin",
    `<header class="band"><div class="band-in"><a class="name" href="index.html">이국진<small>李國珍</small></a><nav>${links}</nav></div></header>`);
  document.body.insertAdjacentHTML("beforeend",
    `<footer>© 이국진 · <a href="https://yggtree.com">세계수</a> · <a href="https://brunch.co.kr/@gukjinlee">브런치</a></footer>`);
}

// 맨 위 '---' 사이의 title·date·summary·link 를 읽는다
function frontMatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  const meta = {};
  if (!m) return { meta, body: text };
  m[1].split("\n").forEach(line => {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  });
  return { meta, body: text.slice(m[0].length) };
}

async function getText(path) {
  const r = await fetch(path, { cache: "no-cache" });
  if (!r.ok) throw new Error(path);
  return r.text();
}

// 페이지 본문을 .md 파일에서 읽어 그린다 (소개·이력·프로젝트)
async function renderMarkdown(path, el) {
  try {
    const { body } = frontMatter(await getText(path));
    el.innerHTML = marked.parse(body);
  } catch (e) {
    el.innerHTML = "<p>내용을 불러오지 못했어요.</p>";
  }
}

// posts 폴더의 글 목록 (최신순)
async function listPosts() {
  let names = [];
  try {
    const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/posts`);
    if (r.ok) names = (await r.json()).map(f => f.name).filter(n => n.endsWith(".md"));
  } catch (e) {}
  if (!names.length) {
    try { names = JSON.parse(await getText("posts/_list.json")); } catch (e) {}
  }
  const posts = await Promise.all(names.map(async name => {
    try {
      const { meta } = frontMatter(await getText(`posts/${name}`));
      return { slug: name.replace(/\.md$/, ""), ...meta };
    } catch (e) { return null; }
  }));
  return posts.filter(p => p && p.title && p.draft !== "true")
              .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}

function postItem(p) {
  const href = p.link || `post.html?p=${encodeURIComponent(p.slug)}`;
  const ext = p.link ? ' target="_blank" rel="noopener"' : "";
  const where = p.link ? '<span class="where">세계수 칼럼</span>' : "";
  return `<li><span class="meta">${p.date || ""}</span><div class="body"><a href="${href}"${ext}>${p.title}</a>${where}
    ${p.summary ? `<p>${p.summary}</p>` : ""}</div></li>`;
}

async function renderPostList(el, limit) {
  const posts = await listPosts();
  const shown = limit ? posts.slice(0, limit) : posts;
  el.innerHTML = shown.length ? `<ul class="posts">${shown.map(postItem).join("")}</ul>` : "<p>아직 글이 없어요.</p>";
}

async function renderPost(el) {
  const slug = new URLSearchParams(location.search).get("p") || "";
  if (!/^[\w-]+$/.test(slug)) { el.innerHTML = "<p>글을 찾지 못했어요.</p>"; return; }
  try {
    const { meta, body } = frontMatter(await getText(`posts/${slug}.md`));
    document.title = `${meta.title} — 이국진`;
    el.classList.add("post");
    el.innerHTML = `<h1>${meta.title}</h1><div class="meta">${meta.date || ""}</div>` + marked.parse(body);
  } catch (e) {
    el.innerHTML = "<p>글을 찾지 못했어요.</p>";
  }
}

header();
