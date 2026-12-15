/*
 * Tạo lại js/data.js từ các file Markdown.
 * Chạy:  node build/build.js   (đứng trong thư mục web-phong-van)
 *
 * Quy ước trong file .md:
 *   ## PHẦN N – TÊN PHẦN          -> một phần (nhóm câu hỏi)
 *   ### Câu N 🟢 Nội dung câu hỏi  -> câu hỏi (🟢 Dễ, 🟡 Trung bình, 🔴 Khó)
 *   ### TH N 🟡 Nội dung câu hỏi   -> tình huống
 *   Phần nào không có câu hỏi "Câu/TH" sẽ được đưa vào tab "Cẩm nang trả lời".
 */
const fs = require('fs');
const path = require('path');
const lib = require('./marked.min.js');
const marked = lib.marked || lib;

// Thư mục chứa các file .md (mặc định: thư mục cha của web-phong-van)
const SRC_DIR = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, '..', 'js', 'data.js');

const FILES = [
  { file: 'Bo-cau-hoi-phong-van-Hanh-chinh-van-phong.md', key: 'cm', group: 'chuyen-mon', name: 'Bộ chuyên môn' },
  { file: 'Bo-cau-hoi-ung-xu-tinh-huong.md', key: 'ux', group: 'ung-xu', name: 'Bộ ứng xử' },
];
const GROUPS = [
  { id: 'chuyen-mon', name: 'Chuyên môn', fig: 'câu hỏi chuyên môn' },
  { id: 'ung-xu', name: 'Ứng xử tình huống', fig: 'tình huống ứng xử' },
  { id: 'cam-nang', name: 'Cẩm nang trả lời', fig: 'mục cẩm nang: STAR, bảng tra cứu, mẹo trả lời' },
];
// Thứ tự các mục trong tab Cẩm nang
const ORD = [/^Hai công cụ/, /^Tổng hợp/, /nguyên tắc vàng/, /hỏi lại/, /^Bảng tra cứu/, /^Cách dùng/];
const LV = { '🟢': ['de', 'Dễ'], '🟡': ['tb', 'Trung bình'], '🔴': ['kho', 'Khó'] };

marked.setOptions({ gfm: true, breaks: true, headerIds: false, mangle: false });

const prep = (t) => t
  .replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/\[([^\]]+)\]\((?:[^)]*\.md|#[^)]*)\)/g, '$1')   // bỏ link tới file .md / mục lục
  .replace(/(\u{1F4A1}|⚠️?)\s*/gu, '');           // bỏ biểu tượng 💡 ⚠️
const md = (t) => marked.parse(prep(t))
  .replace(/<table>/g, '<div class="scroll"><table>')
  .replace(/<\/table>/g, '</table></div>')
  .trim();
const mdi = (t) => marked.parseInline(prep(t));
const clean = (a) => (Array.isArray(a) ? a.join('\n') : a)
  .replace(/\*Chúc bạn phỏng vấn thành công!\*/g, '')
  .replace(/^\s*(---\s*)+/, '').replace(/(\s*---)+\s*$/, '')
  .trim();
const sc = (s) => { const l = s.toLocaleLowerCase('vi'); return l.charAt(0).toLocaleUpperCase('vi') + l.slice(1); };

const sections = [];

function parse(text, f) {
  const lines = text.replace(/\r/g, '').split('\n');
  const pre = [], secs = [];
  let sec = null, it = null, m;
  for (const l of lines) {
    if ((m = l.match(/^## (.+)/))) { sec = { title: m[1].trim(), intro: [], items: [] }; secs.push(sec); it = null; continue; }
    if (sec && (m = l.match(/^### (.+)/))) { it = { head: m[1].trim(), body: [] }; sec.items.push(it); continue; }
    if (!sec) { if (!/^#/.test(l)) pre.push(l); continue; }
    (it ? it.body : sec.intro).push(l);
  }

  secs.forEach((s, i) => {
    if (/^MỤC LỤC/.test(s.title)) return;
    const pm = s.title.match(/^PHẦN\s+(\d+)\s*[–-]\s*(.+)$/);
    const num = pm ? pm[1] : null;
    const name = sc(pm ? pm[2] : s.title);
    const isQ = s.items.some((x) => /^(Câu|TH)\s+\d+/.test(x.head));
    const out = {
      id: `${f.key}-p${num ?? 'x' + i}`,
      group: isQ ? f.group : 'cam-nang',
      label: isQ ? `Phần ${num}` : (num ? `Phần ${num} · ${f.name}` : f.name),
      title: name,
      intro: '',
      items: [],
    };

    if (isQ) {
      const intro = clean(s.intro);
      out.intro = intro ? md(intro) : '';
      s.items.forEach((x) => {
        const q = x.head.match(/^(Câu|TH)\s+(\d+)\s*(🟢|🟡|🔴)?\s*(.*)$/u);
        if (!q) return;
        const lv = LV[q[3]] || ['', ''];
        out.items.push({ id: `${f.key}-${q[2]}`, num: `${q[1]} ${q[2]}`, lv: lv[0], lvName: lv[1], title: mdi(q[4]), html: md(clean(x.body)) });
      });
    } else {
      let intro = clean(s.intro);
      if (/^CÁCH DÙNG/.test(s.title)) { const p = clean(pre); if (p) intro = p + '\n\n' + intro; }
      if (intro) out.items.push({ id: `${out.id}-0`, ref: true, title: mdi(name), html: md(intro) });
      s.items.forEach((x, j) => {
        out.items.push({ id: `${out.id}-${j + 1}`, ref: true, title: mdi(x.head.replace(/^\d+\.\d+\.\s*/, '')), html: md(clean(x.body)) });
      });
    }
    out.ord = ORD.findIndex((r) => r.test(name));
    if (out.ord < 0) out.ord = 99;
    if (out.items.length) sections.push(out);
  });
}

for (const f of FILES) {
  const p = path.join(SRC_DIR, f.file);
  if (!fs.existsSync(p)) { console.error('Không tìm thấy file: ' + p); process.exit(1); }
  parse(fs.readFileSync(p, 'utf8'), f);
}

const cn = sections.filter((s) => s.group === 'cam-nang').sort((a, b) => a.ord - b.ord);
const ordered = [...sections.filter((s) => s.group !== 'cam-nang'), ...cn].map(({ ord, ...s }) => s);

const data = { built: new Date().toLocaleDateString('vi-VN'), groups: GROUPS, sections: ordered };
fs.writeFileSync(OUT, '/* Tự động tạo bởi build/build.js – không sửa tay. */\nwindow.DATA = ' + JSON.stringify(data) + ';\n', 'utf8');

const count = (g) => ordered.filter((s) => s.group === g).reduce((a, s) => a + s.items.length, 0);
console.log(`Đã tạo ${path.relative(process.cwd(), OUT)}: chuyên môn ${count('chuyen-mon')}, ứng xử ${count('ung-xu')}, cẩm nang ${count('cam-nang')} mục.`);
