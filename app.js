const grades = [
  { id: "primary-1", name: "الصف الأول الابتدائي", stage: "primary", number: "١" },
  { id: "primary-2", name: "الصف الثاني الابتدائي", stage: "primary", number: "٢" },
  { id: "primary-3", name: "الصف الثالث الابتدائي", stage: "primary", number: "٣" },
  { id: "primary-4", name: "الصف الرابع الابتدائي", stage: "primary", number: "٤" },
  { id: "primary-5", name: "الصف الخامس الابتدائي", stage: "primary", number: "٥" },
  { id: "primary-6", name: "الصف السادس الابتدائي", stage: "primary", number: "٦" },
  { id: "prep-1", name: "الصف الأول الإعدادي", stage: "prep", number: "١" },
  { id: "prep-2", name: "الصف الثاني الإعدادي", stage: "prep", number: "٢" },
  { id: "prep-3", name: "الصف الثالث الإعدادي", stage: "prep", number: "٣" }
];

const OWNER = "Rafe2772";
const REPO = "Math";
const BRANCH = "main";
const RAW_BASE = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/content`;
const API_BASE = `https://api.github.com/repos/${OWNER}/${REPO}/contents/content`;
const panel = document.getElementById("learningPanel");
const selectionMessage = document.getElementById("selectionMessage");
let navigation = [];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}
function inlineMarkdown(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}
function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r/g, "").split("\n");
  let out = "", inList = false, listType = "";
  const closeList = () => { if (inList) { out += listType === "ol" ? "</ol>" : "</ul>"; inList = false; } };
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) { closeList(); continue; }
    if (/^\|.*\|$/.test(trimmed)) {
      closeList();
      if (/^\|[\s:|-]+\|$/.test(trimmed)) continue;
      const cells = trimmed.split("|").slice(1,-1);
      out += "<div class='table-scroll'><table><tr>" + cells.map(c=>"<td>"+inlineMarkdown(c.trim())+"</td>").join("") + "</tr></table></div>";
      continue;
    }
    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) { closeList(); const level = Math.min(4, heading[1].length + 1); out += `<h${level}>${inlineMarkdown(heading[2])}</h${level}>`; continue; }
    if (/^---+$/.test(trimmed)) { closeList(); out += "<hr>"; continue; }
    if (trimmed.startsWith(">")) { closeList(); out += "<blockquote>" + inlineMarkdown(trimmed.replace(/^>\s?/, "")) + "</blockquote>"; continue; }
    const ordered = trimmed.match(/^\d+[.)]\s+(.+)$/);
    const bullet = trimmed.match(/^[-*]\s+(.+)$/);
    if (ordered || bullet) {
      const type = ordered ? "ol" : "ul";
      if (!inList || listType !== type) { closeList(); out += type === "ol" ? "<ol>" : "<ul>"; inList = true; listType = type; }
      out += "<li>" + inlineMarkdown((ordered || bullet)[1]) + "</li>"; continue;
    }
    closeList();
    out += "<p>" + inlineMarkdown(trimmed) + "</p>";
  }
  closeList();
  return out;
}
function getNavigationLabel(step) {
  if (step.type === "home") return "الرئيسية";
  if (step.type === "grade") return step.grade.name;
  if (step.type === "term" || step.type === "chapter" || step.type === "lesson") return step.title;
  return "";
}
function renderBreadcrumb() {
  const labels = navigation.map(getNavigationLabel).filter(Boolean);
  return `<nav class="learning-breadcrumb" aria-label="مسار التصفح">${labels.map((label,index) =>
    `<span class="breadcrumb-item${index === labels.length-1 ? " current" : ""}">${escapeHtml(label)}</span>`
  ).join("<span class='breadcrumb-separator' aria-hidden='true'>‹</span>")}</nav>`;
}
function showPanel(title, subtitle, body, actions = "") {
  panel.hidden = false;
  panel.innerHTML = `
    ${renderBreadcrumb()}
    <div class="learning-top">
      <div><span class="eyebrow">رياضيات ببساطة</span><h2>${escapeHtml(title)}</h2><p>${escapeHtml(subtitle || "")}</p></div>
      <button class="back-btn" id="backButton" type="button">رجوع ←</button>
    </div>
    ${actions}
    <div class="learning-body">${body}</div>
    <div class="lesson-signature"><span>أعداد وتقديم</span><strong>مستر/ محمد رافع عبدالله عبدالونيس</strong></div>`;
  document.getElementById("backButton").addEventListener("click", goBack);
  panel.scrollIntoView({behavior:"smooth", block:"start"});
}
function setLoading(message) {
  showPanel("جاري التحميل", message, "<div class='loading-line'>من فضلك انتظر قليلًا...</div>");
}
async function getText(path) {
  const response = await fetch(`${RAW_BASE}/${path}`);
  if (!response.ok) throw new Error("تعذر تحميل الملف: " + path);
  return await response.text();
}
async function getDirectory(path) {
  const response = await fetch(`${API_BASE}/${path}?ref=${BRANCH}`);
  if (!response.ok) throw new Error("تعذر تحميل قائمة المحتوى.");
  return await response.json();
}
function extractMarkdownLinks(markdown, folder) {
  const result = [];
  const regex = /\[([^\]]+)\]\(([^)]+\.md)\)/g;
  let match;
  while ((match = regex.exec(markdown)) !== null) {
    const href = match[2].split("#")[0];
    if (/^(https?:|\/)/.test(href)) continue;
    result.push({ title: match[1].replace(/\*\*/g,"").trim(), path: folder + "/" + href });
  }
  return result;
}
async function openGrade(grade) {
  navigation = [{type:"home"}];
  const base = `${grade.id}/term-1`;
  selectionMessage.textContent = "تم اختيار " + grade.name + ". اختر الفصل الدراسي.";
  setLoading("بنجهز محتوى " + grade.name);
  try {
    const readme = await getText(base + "/README.md");
    const terms = [{title:"الفصل الدراسي الأول", path:base, available:true}];
    navigation.push({type:"grade", grade, base, readme});
    showPanel(grade.name, "اختر الفصل الدراسي", terms.map(t=>`<button class="learning-card" data-path="${escapeHtml(t.path)}" data-title="${escapeHtml(t.title)}"><span class="card-icon">📘</span><span><strong>${escapeHtml(t.title)}</strong><small>عرض الفصول والدروس</small></span><b>←</b></button>`).join(""));
    panel.querySelectorAll("[data-path]").forEach(btn=>btn.addEventListener("click",()=>openTerm(btn.dataset.path, btn.dataset.title)));
  } catch (error) {
    showPanel(grade.name, "المحتوى غير متاح حاليًا", "<p>لم نتمكن من تحميل محتوى هذا الصف. حاول مرة أخرى بعد قليل.</p>");
  }
}
async function openTerm(path, title) {
  setLoading("بنحمّل فهرس الفصول");
  try {
    const md = await getText(path + "/README.md");
    const chapters = extractMarkdownLinks(md, path).filter(x=>/chapter-\d+\/README\.md$/.test(x.path));
    navigation.push({type:"term", path, title, md});
    if (!chapters.length) {
      showPanel(title, "معلومات الفصل الدراسي", renderMarkdown(md));
      return;
    }
    const cards = chapters.map((item,i)=>`<button class="learning-card" data-path="${escapeHtml(item.path)}" data-title="${escapeHtml(item.title)}"><span class="card-icon">📗</span><span><strong>${escapeHtml(item.title)}</strong><small>الفصل ${i+1} · الدروس والمهارات</small></span><b>←</b></button>`).join("");
    showPanel(title, "اختر الفصل الذي تريد مذاكرته", "<div class='learning-grid'>" + cards + "</div>");
    panel.querySelectorAll("[data-path]").forEach(btn=>btn.addEventListener("click",()=>openChapter(btn.dataset.path,btn.dataset.title)));
  } catch(error) { showPanel(title,"تعذر تحميل المحتوى","<p>حدث خطأ أثناء تحميل الفصول. تأكد من الاتصال بالإنترنت ثم حاول مرة أخرى.</p>"); }
}
async function openChapter(readmePath, title) {
  setLoading("بنحمّل دروس الفصل");
  try {
    const md = await getText(readmePath);
    const folder = readmePath.substring(0, readmePath.lastIndexOf("/"));
    const lessons = extractMarkdownLinks(md, folder).filter(x=>/lesson.*\.md$/i.test(x.path));
    navigation.push({type:"chapter", readmePath, title, md});
    if (!lessons.length) {
      showPanel(title, "خريطة الفصل ومهاراته", renderMarkdown(md) + "<div class='notice-box'>هذا الفصل موجود في خريطة المنهج، لكن ملفات شرح الدروس التفصيلية لم تُجهز بعد. لن نعرض محتوى غير مكتمل على أنه درس جاهز.</div>");
      return;
    }
    const cards = lessons.map((item,i)=>`<button class="learning-card" data-lesson="${escapeHtml(item.path)}" data-title="${escapeHtml(item.title)}"><span class="card-icon">✏️</span><span><strong>${escapeHtml(item.title)}</strong><small>شرح وأمثلة وتدريبات واختبار</small></span><b>←</b></button>`).join("");
    showPanel(title, "اختر الدرس للبدء", "<div class='learning-grid'>" + cards + "</div>");
    panel.querySelectorAll("[data-lesson]").forEach(btn=>btn.addEventListener("click",()=>openLesson(btn.dataset.lesson,btn.dataset.title)));
  } catch(error) { showPanel(title,"تعذر تحميل الفصل","<p>حاول مرة أخرى بعد قليل.</p>"); }
}
async function openLesson(path, title) {
  setLoading("بنفتح الدرس");
  try {
    const md = await getText(path);
    navigation.push({type:"lesson", path, title});
    const content = renderMarkdown(md);
    showPanel(title, "اقرأ الشرح، ثم حل الأمثلة والتدريبات واختبر نفسك.", content);
  } catch(error) { showPanel(title,"تعذر تحميل الدرس","<p>لم نتمكن من فتح الدرس حاليًا.</p>"); }
}
function goBack() {
  if (navigation.length <= 1) { panel.hidden = true; return; }
  navigation.pop();
  const previous = navigation[navigation.length-1];
  if (previous.type === "home") { panel.hidden = true; return; }
  if (previous.type === "grade") {
    const terms = [{title:"الفصل الدراسي الأول",path:previous.base}];
    showPanel(previous.grade.name,"اختر الفصل الدراسي",terms.map(t=>`<button class="learning-card" data-path="${t.path}" data-title="${t.title}"><span class="card-icon">📘</span><span><strong>${t.title}</strong><small>عرض الفصول والدروس</small></span><b>←</b></button>`).join(""));
    panel.querySelectorAll("[data-path]").forEach(btn=>btn.addEventListener("click",()=>openTerm(btn.dataset.path,btn.dataset.title)));
  } else if (previous.type === "term") {
    const chapters=extractMarkdownLinks(previous.md,previous.path).filter(x=>/chapter-\d+\/README\.md$/.test(x.path));
    showPanel(previous.title,"اختر الفصل الذي تريد مذاكرته","<div class='learning-grid'>"+chapters.map((x,i)=>`<button class="learning-card" data-path="${escapeHtml(x.path)}" data-title="${escapeHtml(x.title)}"><span class="card-icon">📗</span><span><strong>${escapeHtml(x.title)}</strong><small>الفصل ${i+1}</small></span><b>←</b></button>`).join("")+"</div>");
    panel.querySelectorAll("[data-path]").forEach(btn=>btn.addEventListener("click",()=>openChapter(btn.dataset.path,btn.dataset.title)));
  } else if (previous.type === "chapter") {
    const folder = previous.readmePath.substring(0, previous.readmePath.lastIndexOf("/"));
    const lessons = extractMarkdownLinks(previous.md, folder).filter(x=>/lesson.*\\.md$/i.test(x.path));
    if (!lessons.length) {
      showPanel(previous.title, "خريطة الفصل ومهاراته", renderMarkdown(previous.md) + "<div class='notice-box'>هذا الفصل موجود في خريطة المنهج، لكن ملفات شرح الدروس التفصيلية لم تُجهز بعد. لن نعرض محتوى غير مكتمل على أنه درس جاهز.</div>");
    } else {
      const cards = lessons.map(item=>`<button class="learning-card" data-lesson="${escapeHtml(item.path)}" data-title="${escapeHtml(item.title)}"><span class="card-icon">✏️</span><span><strong>${escapeHtml(item.title)}</strong><small>شرح وأمثلة وتدريبات واختبار</small></span><b>←</b></button>`).join("");
      showPanel(previous.title, "اختر الدرس للبدء", "<div class='learning-grid'>" + cards + "</div>");
      panel.querySelectorAll("[data-lesson]").forEach(btn=>btn.addEventListener("click",()=>openLesson(btn.dataset.lesson,btn.dataset.title)));
    }
  }
}
const makeGradeCard = (grade) => {
  const button = document.createElement("button");
  button.className = "grade-card";
  button.type = "button";
  button.dataset.grade = grade.id;
  button.innerHTML = '<span class="grade-number">' + grade.number + '</span><span><strong>' + grade.name + '</strong><small>اضغط لاختيار الصف</small></span>';
  button.addEventListener("click", () => {
    document.querySelectorAll(".grade-card").forEach(card => { card.classList.remove("selected"); card.setAttribute("aria-pressed","false"); });
    button.classList.add("selected");
    button.setAttribute("aria-pressed","true");
    openGrade(grade);
  });
  button.setAttribute("aria-pressed","false");
  return button;
};
const primaryContainer = document.getElementById("primaryGrades");
const prepContainer = document.getElementById("prepGrades");
grades.filter(g=>g.stage==="primary").forEach(g=>primaryContainer.appendChild(makeGradeCard(g)));
grades.filter(g=>g.stage==="prep").forEach(g=>prepContainer.appendChild(makeGradeCard(g)));
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.hidden;
    mainNav.hidden = !isOpen;
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "إغلاق القائمة" : "فتح القائمة");
    menuToggle.textContent = isOpen ? "×" : "☰";
  });
  mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    mainNav.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "فتح القائمة");
    menuToggle.textContent = "☰";
  }));
}
const yearElement = document.getElementById("year");
if (yearElement) yearElement.textContent = new Date().getFullYear();


// تسجيل التطبيق كـ PWA ليعمل بواجهة مستقلة قابلة للتثبيت على الهاتف.
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => console.warn("تعذر تفعيل وضع التطبيق:", error));
  });
}
