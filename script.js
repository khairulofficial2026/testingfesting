// ================================================================
// script.js — সততা প্রি-ক্যাডেট স্কুল ফলাফল পোর্টাল (নতুন মার্কশিট ডিজাইন)
// সব তথ্য Google Sheet + config.js থেকে আসে
// ================================================================

let allRows = [];
let currentRow = null;
let studentMeritData = {}; // "class" -> { roll: { rank, avgGPA, merit } }

const $ = id => document.getElementById(id);
const classSelect = $("classSelect"), rollInput = $("rollInput"), searchBtn = $("searchBtn"),
      statusMsg = $("statusMsg"), printBtn = $("printBtn"), downloadBtn = $("downloadBtn"),
      downloadStatus = $("downloadStatus"), reportContainer = $("reportContainer"),
      viewRoutineBtn = $("viewRoutineBtn"), routineBackBtn = $("routineBackBtn"),
      routinePrintBtn = $("routinePrintBtn"), routineContainer = $("routineContainer"),
      adminBackBtn = $("adminBackBtn"), adminLogin = $("adminLogin"), adminControls = $("adminControls"),
      adminPassword = $("adminPassword"), adminLoginBtn = $("adminLoginBtn"), adminLoginMsg = $("adminLoginMsg"),
      adminClassSelect = $("adminClassSelect"), adminPrintBtn = $("adminPrintBtn"),
      adminStatusMsg = $("adminStatusMsg"), adminPrintArea = $("adminPrintArea");

const BN_DIGITS = ["০","১","২","৩","৪","৫","৬","৭","৮","৯"];
const BN_MONTHS = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
const FONT_CLASS_MAP = { "tiro-bangla":"tiro-bangla-font", "hind-siliguri":"hind-siliguri-font", "baloo-da-2":"baloo-da-2-font" };

// ============ ভাষা (বাংলা / English) ============
// ডিফল্ট বাংলা; উপরের বোতামে যেকোনো সময় বদলানো যায়, পছন্দ localStorage-এ থাকে
let LANG = "bn";
try{ if(localStorage.getItem("sotota_lang") === "en") LANG = "en"; }catch(e){}
function isBn(){ return LANG !== "en"; }
const EN_MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const BN_DAYS_EN = {"রবিবার":"Sunday","সোমবার":"Monday","মঙ্গলবার":"Tuesday","বুধবার":"Wednesday","বৃহস্পতিবার":"Thursday","শুক্রবার":"Friday","শনিবার":"Saturday"};

// সংখ্যা: বাংলা মোডে বাংলা সংখ্যা, English মোডে ইংরেজি সংখ্যা
function digits(str){
  const s = String(str);
  return isBn() ? s.replace(/[0-9]/g, d => BN_DIGITS[d])
                : s.replace(/[০-৯]/g, d => String(BN_DIGITS.indexOf(d)));
}

const SUBJECT_LABELS_EN = {
  "bangla":"Bangla","bangla 1st":"Bangla 1st Paper","bangla 2nd":"Bangla 2nd Paper",
  "english":"English","english 1st":"English 1st Paper","english 2nd":"English 2nd Paper",
  "math":"Math","বা.বি.প(bgs)":"BGS","science":"Science","islamiat":"Religion",
  "hindu dharma 1":"Hindu Religion","gk":"General Knowledge","word book":"Word Book",
  "arabic":"Arabic","quran":"Quran","hindu dharma 2":"Hindu Religion-2",
  "hater lekha":"Handwriting","chitro":"Drawing","__attendance":"Attendance"
};
function subjectLabel(key){
  if(!isBn()) return SUBJECT_LABELS_EN[key] || SUBJECT_LABELS[key] || key;
  if(key === "__attendance") return (typeof ATTENDANCE_LABEL !== "undefined" && ATTENDANCE_LABEL) ? ATTENDANCE_LABEL : "উপস্থিতি";
  return SUBJECT_LABELS[key] || key;
}

// ক্লাসের নাম দেখানো (ড্রপডাউনের value আগের মতোই শীটের মান থাকে)
const CLASS_DISPLAY = {
  "play":["প্লে","PLAY"],"nursery":["নার্সারী","NURSERY"],
  "cadet-1":["ক্যাডেট ওয়ান","CADET-1"],"cadet-2":["ক্যাডেট টু","CADET-2"],
  "cadet-3":["ক্যাডেট থ্রি","CADET-3"],"cadet-4":["ক্যাডেট ফোর","CADET-4"],
  "cadet-5":["ক্যাডেট ফাইভ","CADET-5"],"ক্যাডেট ফাইভ":["ক্যাডেট ফাইভ","CADET-5"]
};
function classDisplay(cls){
  const hit = CLASS_DISPLAY[norm(cls)];
  return hit ? hit[isBn() ? 0 : 1] : cls;
}

function schoolName(){ return isBn() ? SCHOOL_INFO.name : "Sotota Pre-Cadet School"; }
function schoolAddress(){ return isBn() ? SCHOOL_INFO.address : "Nolin Bazar, Gopalpur, Tangail"; }
function examLabel(){
  if(isBn()) return digits(SCHOOL_INFO.examLabel);
  return "3rd Semester Exam Result-2026";
}
function contactLine(){
  const raw = String(SCHOOL_INFO.email || "").trim();
  const phone = (raw.match(/\d{5}-\d{6}/) || [""])[0];
  const phoneHtml = phone ? `<span style="color:#d0283d;font-weight:700">${digits(phone)}</span>` : "";
  const label = isBn() ? "যোগাযোগঃ" : "Contact:";
  const est = isBn() ? `স্থাপিতঃ ${digits(SCHOOL_INFO.established)}ইং` : `Established: ${digits(SCHOOL_INFO.established)}`;
  return `${label} ${phoneHtml} &nbsp;|&nbsp; ${est}`;
}

const REMARKS_EN = {
  "1":"Outstanding result! Keep up the effort. Move ahead towards excellence.",
  "2":"Commendable result! Keep trying for even better.",
  "3":"Commendable result! Keep trying for even better.",
  "4":"Excellent effort! Attend class regularly and keep up the effort.",
  "5":"Excellent effort! Attend class regularly and keep up the effort.",
  "6":"Excellent effort! Attend class regularly and keep up the effort.",
  "7":"Excellent effort! Attend class regularly and keep up the effort.",
  "8":"Excellent effort! Attend class regularly and keep up the effort.",
  "9":"Excellent effort! Attend class regularly and keep up the effort.",
  "10":"Excellent effort! Attend class regularly and keep up the effort.",
  "pass":"Attend class regularly. Try to do even better.",
  "fail":"Work harder to get a better result in the next exam.",
  "improved":"Congratulations! Your result has improved. Keep up this progress.",
  "dropped":"Your result has declined a little this time. Try with more attention.",
  "same":"You have held your previous position. Try to do even better."
};


function getCfg(){
  return {
    useBn:   typeof USE_BENGALI_NUMBERS !== "undefined" ? USE_BENGALI_NUMBERS : true,
    numFont: typeof BENGALI_NUMBER_FONT !== "undefined" ? BENGALI_NUMBER_FONT : "tiro-bangla",
    scale:   typeof GRADE_SCALE !== "undefined" ? GRADE_SCALE : [
      { grade:"A+", min:80, max:100, point:5.00 },
      { grade:"A",  min:60, max:79,  point:4.00 },
      { grade:"B",  min:40, max:59,  point:3.00 },
      { grade:"C",  min:33, max:39,  point:2.00 },
      { grade:"F",  min:0,  max:32,  point:0.00 }
    ],
    pubDate: typeof RESULT_PUBLISH_DATE !== "undefined" ? RESULT_PUBLISH_DATE : ""
  };
}

function toBnDigits(str){
  const c = getCfg();
  const fontClass = FONT_CLASS_MAP[c.numFont] || "tiro-bangla-font";
  return `<span class="bn-number ${fontClass}">${digits(str)}</span>`;
}

// NFC: বাংলা "য়" দুইভাবে টাইপ হতে পারে — দুটোকেই এক করে মেলানোর জন্য
function norm(key){ return String(key || "").normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase(); }

function isNoGradeClass(cls){
  const list = typeof NO_GRADE_CLASSES !== "undefined" ? NO_GRADE_CLASSES : [];
  return list.some(c => norm(c) === norm(cls));
}

function generateMeritLabel(rank){
  if(!rank) return null;
  if(isBn()){
    const suf = {1:"ম",2:"য়",3:"য়",4:"র্থ",5:"ম",6:"ষ্ঠ",7:"ম",8:"ম",9:"ম",10:"ম"}[rank] || "তম";
    return digits(rank) + suf;
  }
  const l = rank % 10, l2 = rank % 100;
  if(l2 >= 11 && l2 <= 13) return rank + "th Merit";
  return rank + (l === 1 ? "st" : l === 2 ? "nd" : l === 3 ? "rd" : "th") + " Merit";
}

// গ্রেড হিসাব — GRADE_SCALE অনুযায়ী (মার্কশিটের গ্রেড টেবিলও একই স্কেল থেকে তৈরি হয়)
function gradeFromPercent(pct){
  for(const s of getCfg().scale){
    if(pct >= s.min) return { grade: s.grade, point: s.point };
  }
  return { grade: "F", point: 0 };
}
function gradeFromGPA(gpa){
  for(const s of getCfg().scale){
    if(gpa >= s.point) return s.grade;
  }
  return "F";
}

function issueTimestamp(){
  const n = new Date();
  const d = `${toBnDigits(n.getDate())}-${toBnDigits(String(n.getMonth()+1).padStart(2,"0"))}-${toBnDigits(n.getFullYear())}`;
  const h = n.getHours() % 12 || 12;
  const t = `${toBnDigits(String(h).padStart(2,"0"))}:${toBnDigits(String(n.getMinutes()).padStart(2,"0"))}`;
  return isBn() ? `ইস্যুর তারিখ: ${d} সময়: ${t}` : `Issue date: ${d} Time: ${t}`;
}

function publishDate(){
  const p = getCfg().pubDate;
  if(p){
    if(isBn()) return digits(p);
    let out = digits(p);
    BN_MONTHS.forEach((m, i) => { out = out.replace(m, EN_MONTHS[i]); });
    return out;
  }
  const n = new Date();
  return `${toBnDigits(n.getDate())} ${isBn() ? BN_MONTHS[n.getMonth()] : EN_MONTHS[n.getMonth()]} ${toBnDigits(n.getFullYear())}`;
}

// মার্কশিট সিরিয়াল: ক্লাসের কোড + রোল (যেমন C52026120 + 11 = C5202612011)
// ক্লাসের নাম থেকে কোড: "ফাইভ"/"Five"/"Class 5"/"৫ম" → 5, "Cadet Two" → 2, "প্লে" → P, "নার্সারী" → N
const CLASS_WORD_CODES = [
  ["nursery","N"],["নার্সারী","N"],["নার্সারি","N"],["play","P"],["প্লে","P"],["kg","K"],["কেজি","K"],
  ["seven","7"],["সেভেন","7"],["সপ্তম","7"],["eight","8"],["এইট","8"],["অষ্টম","8"],
  ["one","1"],["ওয়ান","1"],["প্রথম","1"],["two","2"],["টু","2"],["দ্বিতীয়","2"],
  ["three","3"],["থ্রি","3"],["তৃতীয়","3"],["four","4"],["ফোর","4"],["চতুর্থ","4"],
  ["five","5"],["ফাইভ","5"],["পঞ্চম","5"],["six","6"],["সিক্স","6"],["ষষ্ঠ","6"]
];
function classCode(cls){
  const n = norm(cls).replace(/[০-৯]/g, c => BN_DIGITS.indexOf(c));
  const d = n.match(/\d+/);
  if(d) return String(parseInt(d[0], 10));
  const hit = CLASS_WORD_CODES.find(([w]) => n.includes(norm(w)));
  return hit ? hit[1] : n.replace(/[^a-z\u0980-\u09ff]/g, "").slice(0, 2).toUpperCase();
}

// মার্কশিট সিরিয়াল = C + ক্লাস কোড + সাল + পরীক্ষার কোড + রোল (যেমন C5 2026 120 11 → C5202612011)
// config.js-এর SERIAL_CODES-এ কোনো ক্লাসের কোড নিজে দিলে সেটাই ব্যবহার হবে
function getSerialNo(row){
  if(!row["class"] || !row["roll"]) return "";
  const pad = typeof SERIAL_ROLL_DIGITS !== "undefined" ? SERIAL_ROLL_DIGITS : 0;
  const roll = String(row["roll"]).trim().padStart(pad, "0");
  const custom = typeof SERIAL_CODES !== "undefined" ? SERIAL_CODES : {};
  const key = Object.keys(custom).find(k => norm(k) === norm(row["class"]));
  if(key) return custom[key] + roll;
  const year = typeof SERIAL_YEAR !== "undefined" ? SERIAL_YEAR : new Date().getFullYear();
  const exam = typeof SERIAL_EXAM_CODE !== "undefined" ? SERIAL_EXAM_CODE : "";
  return "C" + classCode(row["class"]) + year + exam + roll;
}

// স্বাক্ষর: শ্রেণি শিক্ষকের স্বাক্ষর ক্লাস অনুযায়ী (নাম বা ক্লাস কোড মিললেই হবে, যেমন "ফোর" = "Four" = "Class 4")
function getTeacherSign(row){
  if(typeof TEACHER_SIGNS === "undefined") return "";
  const key = Object.keys(TEACHER_SIGNS).find(k =>
    norm(k) === norm(row["class"]) || classCode(k) === classCode(row["class"]));
  return key ? TEACHER_SIGNS[key] : "";
}
function signImg(src, extraClass){
  return src ? `<img class="ms-sign-img ${extraClass || ""}" src="${src}" alt="" onerror="this.style.display='none'">` : "";
}
// config.js থেকে স্বাক্ষর ও QR-এর সাইজ (না থাকলে ডিফল্ট)
function sizeCfg(){
  const num = (v, d) => { const n = parseFloat(v); return isNaN(n) || n <= 0 ? d : n; };
  return {
    teacher:   num(typeof TEACHER_SIGN_HEIGHT   !== "undefined" ? TEACHER_SIGN_HEIGHT   : null, 34),
    principal: num(typeof PRINCIPAL_SIGN_HEIGHT !== "undefined" ? PRINCIPAL_SIGN_HEIGHT : null, 34),
    qr:        num(typeof QR_CODE_SIZE          !== "undefined" ? QR_CODE_SIZE          : null, 58)
  };
}

// QR-এর লিংক: সিরিয়াল থাকলে ?verify=সিরিয়াল, না থাকলে ?class=..&roll=..
function getVerifyUrl(row){
  const base = (typeof SITE_URL !== "undefined" && SITE_URL) ? SITE_URL.replace(/\/+$/, "") : location.origin;
  const serial = getSerialNo(row);
  return serial
    ? `${base}/?verify=${encodeURIComponent(serial)}`
    : `${base}/?class=${encodeURIComponent(row["class"] || "")}&roll=${encodeURIComponent(row["roll"] || "")}`;
}

function getSubjectKeys(){ return Object.keys(SUBJECT_LABELS); }

// একটি বিষয়ের সব তথ্য — Sheet-এ total/%/grade/gpa/result থাকলে সেটাই, না থাকলে নিজে হিসাব
function getSubjectMarks(row, key){
  const S = {
    mt2:    typeof MT2_COLUMN_SUFFIX     !== "undefined" ? MT2_COLUMN_SUFFIX     : " mt2",
    max:    typeof MAX_COLUMN_SUFFIX     !== "undefined" ? MAX_COLUMN_SUFFIX     : " max",
    total:  typeof TOTAL_COLUMN_SUFFIX   !== "undefined" ? TOTAL_COLUMN_SUFFIX   : " total",
    pct:    typeof PERCENT_COLUMN_SUFFIX !== "undefined" ? PERCENT_COLUMN_SUFFIX : " %",
    grade:  typeof GRADE_COLUMN_SUFFIX   !== "undefined" ? GRADE_COLUMN_SUFFIX   : " grade",
    result: typeof RESULT_COLUMN_SUFFIX  !== "undefined" ? RESULT_COLUMN_SUFFIX  : " result",
    point:  typeof POINT_COLUMN_SUFFIX   !== "undefined" ? POINT_COLUMN_SUFFIX   : " gpa"
  };
  const defMax = typeof DEFAULT_MAX_MARKS !== "undefined" ? DEFAULT_MAX_MARKS : 100;

  const obtained = parseFloat(row[key]);
  const mt2 = parseFloat(row[key + S.mt2]);
  const maxS = parseFloat(row[key + S.max]);
  const hasAny = !isNaN(obtained) || !isNaN(mt2);
  const max = isNaN(maxS) ? defMax : maxS;
  const ob = isNaN(obtained) ? 0 : obtained;
  const m2 = isNaN(mt2) ? 0 : mt2;

  const totS = parseFloat(row[key + S.total]);
  const total = isNaN(totS) ? ob + m2 : totS;
  const pctS = parseFloat(row[key + S.pct]);
  const pct = isNaN(pctS) ? (max ? total / max * 100 : 0) : pctS;
  const gS = (row[key + S.grade] || "").trim();
  const grade = gS || gradeFromPercent(pct).grade;
  const pS = parseFloat(row[key + S.point]);
  const point = isNaN(pS) ? gradeFromPercent(pct).point : pS;
  const rS = (row[key + S.result] || "").trim().toLowerCase();
  const result = rS ? ((rS === "fail" || rS === "ফেল") ? "FAIL" : "PASS") : (pct >= 33 ? "PASS" : "FAIL");

  return { obtained: ob, mt2: m2, hasMt2: !isNaN(mt2), max, total, pct, grade, point, result, hasAny };
}

function getCombinedAttendance(row){
  if(typeof ATTENDANCE_ADD_TO_TOTAL === "undefined" || !ATTENDANCE_ADD_TO_TOTAL) return null;
  const v = parseFloat(row["attendance"]);
  if(isNaN(v)) return null;
  return { obtained: v, max: typeof ATTENDANCE_MAX_MARKS !== "undefined" ? ATTENDANCE_MAX_MARKS : 10 };
}

// একজন শিক্ষার্থীর সব লাইন (বিষয় + উপস্থিতি) এবং মোট হিসাব — মার্কশিট ও মেরিট দুটোতেই একই হিসাব
function computeStudent(row){
  const items = [];
  let totalObtained = 0, totalMax = 0, totalPoints = 0, count = 0, failCount = 0;

  getSubjectKeys().forEach(key => {
    const m = getSubjectMarks(row, key);
    if(!m.hasAny) return;
    if(m.result === "FAIL") failCount++;
    totalObtained += m.total; totalMax += m.max; totalPoints += m.point; count++;
    items.push({ key, label: SUBJECT_LABELS[key] || key, mt2: m.hasMt2 ? m.mt2 : null, sem: m.obtained,
                 total: m.total, max: m.max, pct: m.pct, point: m.point, grade: m.grade, result: m.result });
  });

  // উপস্থিতি: নম্বর টোটালে ও পয়েন্ট GPA-তে যোগ হবে, কিন্তু ফেল করলেও পুরো রেজাল্ট FAILED হবে না
  const att = getCombinedAttendance(row);
  if(att){
    const pct = att.obtained / att.max * 100;
    const g = gradeFromPercent(pct);
    totalObtained += att.obtained; totalMax += att.max; totalPoints += g.point; count++;
    items.push({ key: "__attendance", label: typeof ATTENDANCE_LABEL !== "undefined" ? ATTENDANCE_LABEL : "উপস্থিতি",
                 mt2: null, sem: att.obtained, total: att.obtained, max: att.max, pct, point: g.point, grade: g.grade,
                 result: pct >= 33 ? "PASS" : "FAIL" });
  }

  return { items, totalObtained, totalMax, failCount, avgGPA: count ? totalPoints / count : 0 };
}

// ============ মেরিট ============
// নিয়ম: পাস করা আগে > Total বেশি > GPA বেশি > সব সমান হলে একই Rank
function calculateMeritForAllClasses(){
  studentMeritData = {};
  if(typeof ENABLE_MERIT_SYSTEM === "undefined" || !ENABLE_MERIT_SYSTEM) return;
  const limit = typeof MERIT_POSITION_LIMIT !== "undefined" ? MERIT_POSITION_LIMIT : 99999;
  const classes = [...new Set(allRows.map(r => r["class"]).filter(Boolean))];

  classes.forEach(cls => {
    const list = allRows.filter(r => norm(r["class"]) === norm(cls))
      .map(row => ({ row, ...computeStudent(row) }));

    list.sort((a, b) => {
      if((a.failCount > 0) !== (b.failCount > 0)) return a.failCount > 0 ? 1 : -1;
      if(b.totalObtained !== a.totalObtained) return b.totalObtained - a.totalObtained;
      return b.avgGPA - a.avgGPA;
    });

    const map = studentMeritData[norm(cls)] = {};
    let lastRank = 0;
    list.forEach((it, i) => {
      const p = list[i - 1];
      const same = p && (p.failCount > 0) === (it.failCount > 0) &&
                   p.totalObtained === it.totalObtained && p.avgGPA === it.avgGPA;
      const rank = same ? lastRank : i + 1;
      lastRank = rank;
      map[it.row["roll"]] = { rank, avgGPA: it.avgGPA, merit: rank <= limit ? generateMeritLabel(rank) : null };
    });
  });
}

// অগ্রাধিকার: ফেল > আগের পরীক্ষার তুলনায় র‍্যাঙ্ক পরিবর্তন > REMARKS_BY_RANK
function getRemarksForStudent(rank, anyFail, prevRank){
  if(!isBn()){
    if(anyFail) return REMARKS_EN["fail"];
    if(rank && prevRank) return REMARKS_EN[rank < prevRank ? "improved" : rank > prevRank ? "dropped" : "same"];
    if(rank && REMARKS_EN[String(rank)]) return REMARKS_EN[String(rank)];
    return REMARKS_EN["pass"];
  }
  if(anyFail) return REMARKS_BY_RANK["fail"] || "আরও পরিশ্রম করে পরবর্তী পরীক্ষায় ভালো ফলাফল করতে হবে।";
  if(rank && prevRank && typeof REMARKS_BY_CHANGE !== "undefined"){
    if(rank < prevRank) return REMARKS_BY_CHANGE.improved;
    if(rank > prevRank) return REMARKS_BY_CHANGE.dropped;
    return REMARKS_BY_CHANGE.same;
  }
  if(rank && REMARKS_BY_RANK[String(rank)]) return REMARKS_BY_RANK[String(rank)];
  return REMARKS_BY_RANK["pass"] || "নিয়মিত ক্লাসে উপস্থিত থাকবে। আরও ভালো করার চেষ্টা করবে।";
}

// ============ মার্কশিট (নমুনা প্রগতিপত্রের মতো ডিজাইন) ============
// একই ক্লাসের সবার মধ্যে প্রতি বিষয়ে সর্বোচ্চ মোট নম্বর
function highestInClass(row){
  const map = {};
  allRows.filter(r => norm(r["class"]) === norm(row["class"])).forEach(r => {
    computeStudent(r).items.forEach(it => {
      if(map[it.key] === undefined || it.total > map[it.key]) map[it.key] = it.total;
    });
  });
  return map;
}

function buildReportCardHTML(row){
  const bn = isBn();
  const noGrade = isNoGradeClass(row["class"]);
  const s = computeStudent(row);
  const passed = s.failCount === 0;

  const meritInfo = studentMeritData[norm(row["class"])] ? studentMeritData[norm(row["class"])][row["roll"]] : null;
  const rank = meritInfo ? meritInfo.rank : null;
  const meritText = rank ? generateMeritLabel(rank).replace(/\s*Merit$/i, "") : "-";
  const showExcellent = typeof EXCELLENT_BADGE_CLASSES !== "undefined" &&
    EXCELLENT_BADGE_CLASSES.some(c => norm(c) === norm(row["class"])) &&
    rank && rank <= (typeof EXCELLENT_BADGE_LIMIT !== "undefined" ? EXCELLENT_BADGE_LIMIT : 3);

  let remarks = row["remarks"];
  if(!remarks){
    const p = parseInt(row["previous rank"], 10);
    remarks = getRemarksForStudent(rank, !passed, isNaN(p) ? null : p);
  }
  const serial = getSerialNo(row);
  const father = row["father's name"] || row["fathers name"] || row["father name"] || row["father"] || "";
  const mother = row["mother's name"] || row["mothers name"] || row["mother name"] || row["mother"] || "";
  const section = row["section"] || row["শাখা"] || "";
  const session = row["session"] || "2026";
  const studentId = row["id"] || row["student id"] || "";
  const passFail = passed ? (bn ? "উত্তীর্ণ" : "Passed") : (bn ? "অনুত্তীর্ণ" : "Failed");

  const subjectRows = s.items.map(it => `
    <tr>
      <td class="ms-sub">${subjectLabel(it.key)}</td>
      <td>${toBnDigits(it.max)}</td>
      <td>${it.mt2 === null ? "–" : toBnDigits(it.mt2)}</td>
      <td>${toBnDigits(it.sem)}</td>
      <td class="ms-obt">${toBnDigits(it.total)}</td>
      <td>${toBnDigits(Math.round(it.pct))}%</td>
      <td class="${it.result === "FAIL" ? "ms-fail" : ""}">${noGrade ? (bn ? (it.result === "FAIL" ? "ফেল" : "পাস") : it.result) : it.grade}</td>
      <td>${noGrade ? "-" : toBnDigits(it.point.toFixed(2))}</td>
    </tr>`).join("");

  const gradeRows = getCfg().scale.map(g =>
    `<tr><td>${g.grade}</td><td>${toBnDigits(g.min)} - ${toBnDigits(g.max)}</td><td>${toBnDigits(Number(g.point).toFixed(2))}</td></tr>`).join("");


  return `
  <div class="report-outer" style="--sign-t:${sizeCfg().teacher}px;--sign-p:${sizeCfg().principal}px;--qr:${sizeCfg().qr}px;">
    <div class="report-inner">
      <div class="ms-header">
        <img class="ms-logo" src="${typeof SCHOOL_LOGO !== "undefined" ? SCHOOL_LOGO : "logo.png"}" alt="" onerror="this.style.display='none'">
        ${serial ? `<div class="ms-serial">SLNo-<b>${serial}</b></div>` : ""}
        <h2 class="ms-school">${schoolName()}</h2>
        <p class="ms-addr">${schoolAddress()}</p>
        <p class="ms-addr">${contactLine()}</p>
        <p class="ms-exam"><span>${examLabel()}</span></p>
        <p class="ms-cls"><span>${classDisplay(row["class"] || "")}</span></p>
      </div>

      <div class="ms-top">
        <table class="ms-info">
          <tr><td colspan="3" class="ms-pub">${bn ? "শিক্ষার্থীর তথ্য" : "Student Information"}</td></tr>
          <tr><td>${bn ? "নাম" : "Name"}</td><td class="ms-colon">:</td><td>${row["name"] || "-"}</td></tr>
          ${father ? `<tr><td>${bn ? "পিতার নাম" : "Father's Name"}</td><td class="ms-colon">:</td><td>${father}</td></tr>` : ""}
          ${mother ? `<tr><td>${bn ? "মাতার নাম" : "Mother's Name"}</td><td class="ms-colon">:</td><td>${mother}</td></tr>` : ""}
          <tr><td>${bn ? "শ্রেণি" : "Class"}</td><td class="ms-colon">:</td><td>${classDisplay(row["class"] || "")}${section ? `<span class="ms-sec">${bn ? "শাখা :" : "Section :"} <b>${section}</b></span>` : ""}</td></tr>
          <tr><td>${bn ? "রোল" : "Roll"}</td><td class="ms-colon">:</td><td>${toBnDigits(row["roll"] || "-")}</td></tr>
          <tr><td>${bn ? "শিক্ষাবর্ষ" : "Session"}</td><td class="ms-colon">:</td><td>${toBnDigits(session)}${studentId ? `<span class="ms-sec">${bn ? "আইডি :" : "ID :"} <b>${digits(studentId)}</b></span>` : ""}</td></tr>
        </table>
        ${noGrade ? "" : `<table class="ms-grade"><tr><th>${bn ? "গ্রেড" : "Grade"}</th><th>${bn ? "নম্বর (%)" : "Marks (%)"}</th><th>${bn ? "পয়েন্ট" : "Point"}</th></tr>${gradeRows}</table>`}
      </div>

      <div class="ms-grade-title">${bn ? "গ্রেড শিট" : "Grade Sheet"}</div>
      <table class="ms-marks">
        <colgroup><col style="width:30%"><col style="width:10%"><col style="width:9%"><col style="width:12%"><col style="width:11%"><col style="width:9%"><col style="width:9%"><col style="width:10%"></colgroup>
        <tr>
          <th rowspan="2">${bn ? "বিষয়ের নাম" : "Name Of Subject"}</th>
          <th rowspan="2">${bn ? "পূর্ণমান" : "Full Marks"}<br><small class="ms-head-total">(${toBnDigits(s.totalMax)})</small></th>
          <th colspan="2">${bn ? "প্রাপ্ত নম্বর" : "Obtaining Marks"}</th>
          <th rowspan="2">${bn ? "মোট নম্বর" : "Total marks"}</th>
          <th rowspan="2">${bn ? "নম্বর (%)" : "Marks (%)"}</th>
          <th rowspan="2">${bn ? "লেটার গ্রেড" : "Letter Grade"}</th>
          <th rowspan="2">${bn ? "গ্রেড পয়েন্ট" : "Grade Point"}</th>
        </tr>
        <tr>
          <th>${bn ? "মডেল টেস্ট" : "Model"}</th>
          <th>${bn ? "সেমিস্টার" : "Semester"}</th>
        </tr>
        ${subjectRows}
      </table>

      <div class="ms-summary">
        <div><span>${bn ? "মোট প্রাপ্ত নম্বর" : "Total Marks"}</span><b class="ms-sum-total">${toBnDigits(s.totalObtained)}</b></div>
        <div><span>${bn ? "জিপিএ" : "GPA"}</span><b class="ms-sum-gpa">${noGrade ? "-" : s.avgGPA.toFixed(2)}</b></div>
        <div><span>${bn ? "লেটার গ্রেড" : "Letter Grade"}</span><b class="ms-sum-grade">${noGrade ? (bn ? (passed ? "পাস" : "ফেল") : (passed ? "PASS" : "FAIL")) : gradeFromGPA(s.avgGPA)}</b></div>
        <div><span>${bn ? "মেধাক্রম" : "Merit"}</span><b class="ms-sum-merit">${meritText} (${passFail})</b>${showExcellent ? ` <span class="ms-badge">🌟 ${bn ? "চমৎকার" : "Excellent"}</span>` : ""}</div>
      </div>

      <div class="ms-remarks"><b>${bn ? "মন্তব্য:" : "Remarks:"}</b> ${remarks}</div>

      <div class="ms-sign">
        <div>${signImg(getTeacherSign(row), "ms-sign-teacher")}<span class="ms-sign-line">${bn ? "শ্রেণি শিক্ষক" : "Class Teacher"}</span></div>
        <div><span class="ms-sign-line">${bn ? "অভিভাবক" : "Guardian"}</span></div>
        <div>${signImg(typeof PRINCIPAL_SIGN !== "undefined" ? PRINCIPAL_SIGN : "", "ms-sign-principal")}<span class="ms-sign-line">${bn ? "অধ্যক্ষ/প্রধান শিক্ষক" : "Principal / Head Teacher"}</span></div>
      </div>

      <div class="ms-footer">
        <div class="ms-qr">
          <img src="https://api.qrserver.com/v1/create-qr-code/?size=${Math.max(180, Math.round(sizeCfg().qr * 3))}x${Math.max(180, Math.round(sizeCfg().qr * 3))}&margin=0&data=${encodeURIComponent(getVerifyUrl(row))}" alt="QR">
          <span>${bn ? "মার্কশিট যাচাই করতে কিউআর কোড স্ক্যান করুন" : "Scan the QR code to verify this mark sheet"}<br><small>${(typeof SITE_URL !== "undefined" && SITE_URL) || location.origin}</small></span>
        </div>
        <span class="ms-issue">${issueTimestamp()}</span>
      </div>
    </div>
  </div>`;
}

// ============ এক পেইজে ফিট ============
// প্রতিটা মার্কশিটের আসল উচ্চতা A4 লেআউটে মেপে দেখে; এক পেইজের চেয়ে বড় হলে
// প্রিন্টে কতটা ছোট করতে হবে (--fit) সেটা বসিয়ে দেয়। ফলে কখনো ২ পেইজ হবে না।
const A4_CONTENT_PX = 276 * 96 / 25.4; // প্রিন্টে মার্কশিটের উচ্চতা (276mm)
function fitReportsToA4(root){
  (root || document).querySelectorAll(".report-outer").forEach(outer => {
    const inner = outer.querySelector(".report-inner");
    if(!inner) return;
    outer.classList.add("a4-mode");
    const prevMin = inner.style.minHeight;
    const prevWidth = inner.style.width;
    inner.style.minHeight = "0";
    const natural = inner.scrollHeight;
    // প্রিন্টে inner-এর প্রস্থ 198mm/fit হয়, তাই প্রস্থ বদলালে উচ্চতাও বদলায়।
    // কয়েকবার মেপে fit ঠিক করা হয় যাতে মার্কশিট পুরো A4 জুড়ে থাকে,
    // নিচে জায়গাও না বাঁচে, আবার অন্য পেইজেও না যায়।
    let fit = Math.min(1.5, Math.max(0.45, A4_CONTENT_PX / natural));
    for(let i = 0; i < 4; i++){
      inner.style.width = (198 / fit) + "mm";
      const rendered = inner.scrollHeight * fit;
      if(!rendered) break;
      const next = Math.min(1.5, Math.max(0.45, fit * (A4_CONTENT_PX * 0.995) / rendered));
      if(Math.abs(next - fit) < 0.002){ fit = next; break; }
      fit = next;
    }
    inner.style.width = prevWidth;
    inner.style.minHeight = prevMin;
    outer.classList.remove("a4-mode");
    outer.style.setProperty("--fit", fit.toFixed(4));
  });
}
function refitAll(){ fitReportsToA4(reportContainer); fitReportsToA4(adminPrintArea); }
if(document.fonts && document.fonts.ready) document.fonts.ready.then(refitAll);
window.addEventListener("beforeprint", refitAll);

// ============ ডেটা লোড (একাধিক শীট) ============
function parseOneSheet(url){
  return new Promise(resolve => {
    let done = false;
    const finish = rows => { if(done) return; done = true; clearTimeout(timer); resolve(rows); };
    const timer = setTimeout(() => finish([]), 25000); // নেট স্লো হলে ২৫ সেকেন্ড পর থেমে যাবে
    Papa.parse(url, {
      download: true, header: true, skipEmptyLines: true,
      complete: res => finish(res.data.map(r => {
        const c = {};
        Object.keys(r).forEach(k => c[norm(k)] = String(r[k] || "").trim());
        return c;
      })),
      error: () => finish([])
    });
  });
}

async function loadData(){
  const urls = (SHEET_CSV_URLS || []).filter(u => u && !u.includes("PASTE_"));
  if(!urls.length){ classSelect.innerHTML = `<option value="">⚠️ ${isBn() ? "কনফিগ ফাইলে শীট লিংক বসান" : "Add sheet links in config.js"}</option>`; return; }
  classSelect.innerHTML = `<option value="">${isBn() ? "লোড হচ্ছে..." : "Loading..."}</option>`;
  allRows = (await Promise.all(urls.map(parseOneSheet))).flat();
  if(!allRows.length){
    classSelect.innerHTML = `<option value="">⚠️ ${isBn() ? "লোড ব্যর্থ হয়েছে, নিচে ক্লিক করুন" : "Loading failed, click below"}</option><option value="__retry__">🔄 ${isBn() ? "আবার চেষ্টা করুন" : "Try again"}</option>`;
    return;
  }
  calculateMeritForAllClasses();
  setTimeout(handleVerifyLink, 0); // QR স্ক্যান করে আসলে সরাসরি মার্কশিট দেখাবে
  populateClasses(classSelect);
  populateClasses(adminClassSelect, true);
}

function populateClasses(sel, withAll){
  const classes = [...new Set(allRows.map(r => r["class"]).filter(Boolean))];
  if(!classes.length){ sel.innerHTML = `<option value="">${isBn() ? "কোনো ক্লাস পাওয়া যায়নি" : "No class found"}</option>`; return; }
  sel.innerHTML = (withAll ? `<option value="__all__">${isBn() ? "সব ক্লাস" : "All classes"}</option>` : "") +
    classes.map(c => `<option value="${c}">${classDisplay(c)}</option>`).join("");
}

// ============ সার্চ ============
// ============ ফলাফল প্রকাশ নিয়ন্ত্রণ ============
// config.js-এ RESULT_PUBLISHED = false থাকলে সাধারণ মানুষ রেজাল্ট দেখতে পারবে না,
// শুধু এডমিন লগইন করে দেখতে/প্রিন্ট করতে পারবে। true করলেই সবাই দেখতে পারবে।
function isAdminSession(){
  try{ return sessionStorage.getItem("sotota_admin") === "1"; }catch(e){ return false; }
}
function resultsOpen(){
  const published = typeof RESULT_PUBLISHED === "undefined" ? true : RESULT_PUBLISHED;
  return published || isAdminSession();
}
function notPublishedMsg(){
  return typeof RESULT_NOT_PUBLISHED_MSG !== "undefined" && RESULT_NOT_PUBLISHED_MSG
    ? RESULT_NOT_PUBLISHED_MSG : (isBn() ? "⏳ ফলাফল এখনো প্রকাশিত হয়নি। প্রকাশের পর এখানে দেখতে পারবেন।" : "⏳ The result has not been published yet. You can view it here after publication.");
}
function showPublishState(){
  const published = typeof RESULT_PUBLISHED === "undefined" ? true : RESULT_PUBLISHED;
  const note = $("publishNote");
  if(!note) return;
  if(published){ note.classList.add("hidden"); return; }
  note.textContent = isAdminSession()
    ? (isBn() ? "🔒 এডমিন প্রিভিউ: ফলাফল এখনো সবার জন্য খোলা হয়নি — শুধু আপনি দেখতে পারছেন।" : "🔒 Admin preview: the result is not open to everyone yet — only you can see it.")
    : notPublishedMsg();
  note.className = "publish-note " + (isAdminSession() ? "admin" : "");
}

function searchResult(){
  const cls = classSelect.value, roll = rollInput.value.trim();
  statusMsg.textContent = "";
  if(!resultsOpen()){ statusMsg.textContent = notPublishedMsg(); return; }
  if(!cls){ statusMsg.textContent = isBn() ? "অনুগ্রহ করে শ্রেণী নির্বাচন করুন" : "Please select a class"; return; }
  if(!roll){ statusMsg.textContent = isBn() ? "অনুগ্রহ করে রোল নম্বর দিন" : "Please enter the roll number"; return; }
  const match = allRows.find(r => norm(r["class"]) === norm(cls) && r["roll"] === roll);
  if(!match){ statusMsg.textContent = isBn() ? "এই রোল নম্বরের কোনো ফলাফল পাওয়া যায়নি" : "No result found for this roll number"; return; }
  currentRow = match;
  reportContainer.innerHTML = buildReportCardHTML(match);
  goToPage("resultPage");
  fitReportsToA4(reportContainer);
}

function goToPage(id){
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  $(id).classList.add("active");
  window.scrollTo(0, 0);
}

// ============ রুটিন ============
function buildRoutineHTML(){
  if(typeof ROUTINE_INFO === "undefined") return `<p class="status-msg">${isBn() ? "রুটিন এখনো যোগ করা হয়নি।" : "Routine has not been added yet."}</p>`;
  const head = `<th>${isBn() ? "শ্রেণি" : "Class"}</th><th>${isBn() ? "সময়" : "Time"}</th>` + ROUTINE_INFO.dates.map(d => `<th>${digits(d.date)}<br>${isBn() ? d.day : (BN_DAYS_EN[d.day] || d.day)}</th>`).join("");
  const body = ROUTINE_INFO.classes.map(c =>
    `<tr><td class="subj-name">${c.name}</td><td>${c.time}</td>${c.subjects.map(s => `<td>${s || "-"}</td>`).join("")}</tr>`).join("");
  return `
    <div class="routine-header"><h2>${schoolName()}</h2><p class="routine-title">${isBn() ? digits(ROUTINE_INFO.title) : "2nd Semester Exam-2026 Routine"}</p></div>
    <div class="table-scroll"><table class="routine-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
    <div class="routine-rules"><h3>${isBn() ? "নিয়মাবলীঃ" : "Rules:"}</h3><ol>${ROUTINE_INFO.rules.map(r => `<li>${r}</li>`).join("")}</ol></div>`;
}

// ============ এডমিন ============
function adminLoginCheck(){
  if(adminPassword.value.trim() === ADMIN_PASSWORD){
    adminLogin.classList.add("hidden");
    adminControls.classList.remove("hidden");
    adminLoginMsg.textContent = "";
    try{ sessionStorage.setItem("sotota_admin", "1"); }catch(e){}
    showPublishState();
  } else adminLoginMsg.textContent = isBn() ? "ভুল পাসওয়ার্ড" : "Wrong password";
}

function adminPrintAll(){
  const cls = adminClassSelect.value;
  if(!cls){ adminStatusMsg.textContent = isBn() ? "অনুগ্রহ করে শ্রেণী নির্বাচন করুন" : "Please select a class"; return; }
  const rows = cls === "__all__" ? allRows : allRows.filter(r => norm(r["class"]) === norm(cls));
  if(!rows.length){ adminStatusMsg.textContent = isBn() ? "এই ক্লাসে কোনো শিক্ষার্থী পাওয়া যায়নি" : "No student found in this class"; adminPrintArea.innerHTML = ""; return; }
  adminStatusMsg.innerHTML = isBn() ? `${toBnDigits(rows.length)} টি মার্কশিট তৈরি হয়েছে — প্রিন্ট ডায়ালগ খুলছে...` : `${toBnDigits(rows.length)} mark sheets created — opening print dialog...`;
  window._lastAdminRows = rows;
  adminPrintArea.innerHTML = rows.map(r => `<div class="print-page">${buildReportCardHTML(r)}</div>`).join("");
  const mode = document.querySelector('input[name="adminPrintMode"]:checked');
  adminPrintArea.classList.toggle("grayscale-print", !!mode && mode.value === "bw");
  fitReportsToA4(adminPrintArea);
  setTimeout(() => window.print(), 300);
}

// ============ PDF ডাউনলোড ============
async function downloadCurrentReportPDF(){
  if(!currentRow) return;
  downloadBtn.disabled = true;
  downloadStatus.style.color = "var(--muted)";
  downloadStatus.textContent = isBn() ? "পিডিএফ তৈরি হচ্ছে, একটু অপেক্ষা করুন..." : "Creating PDF, please wait...";
  try{
    const target = reportContainer.querySelector(".report-outer");
    window.scrollTo(0, 0);
    if(document.fonts && document.fonts.ready) await document.fonts.ready;
    await Promise.all([...target.querySelectorAll("img")].map(img => img.complete ? null :
      new Promise(r => { img.addEventListener("load", r, {once:true}); img.addEventListener("error", r, {once:true}); })));

    // PDF সবসময় A4 ডেস্কটপ লেআউটে হবে (মোবাইলেও) — ক্যাপচারের সময় সাময়িকভাবে ৭৯৪px চওড়া
    target.classList.add("a4-mode");
    const canvas = await html2canvas(target, { scale: 2, backgroundColor: "#ffffff", useCORS: true,
      allowTaint: true, logging: false, scrollX: 0, scrollY: 0, windowWidth: 900 });
    target.classList.remove("a4-mode");

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight();
    let w = pw, h = pw * canvas.height / canvas.width;
    if(h > ph){ h = ph; w = ph * canvas.width / canvas.height; } // এক পেইজে ফিট
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", (pw - w) / 2, (ph - h) / 2, w, h);

    const name = (currentRow["name"] || "student").replace(/[^\w\u0980-\u09FF]+/g, "_");
    pdf.save(`${name}_Roll-${currentRow["roll"] || ""}_Result.pdf`);
    downloadStatus.style.color = "#0a8a4a";
    downloadStatus.textContent = isBn() ? "✅ ডাউনলোড সম্পন্ন হয়েছে!" : "✅ Download complete!";
  } catch(e){
    downloadStatus.style.color = "var(--red)";
    downloadStatus.textContent = isBn() ? "দুঃখিত, পিডিএফ তৈরি করা যায়নি। আবার চেষ্টা করুন।" : "Sorry, the PDF could not be created. Please try again.";
  } finally {
    const t = reportContainer.querySelector(".report-outer");
    if(t) t.classList.remove("a4-mode");
    downloadBtn.disabled = false;
  }
}

// ============ ইভেন্ট ============
classSelect.addEventListener("change", () => { if(classSelect.value === "__retry__") loadData(); });
searchBtn.addEventListener("click", searchResult);
rollInput.addEventListener("keydown", e => { if(e.key === "Enter") searchResult(); });
printBtn.addEventListener("click", () => window.print());
downloadBtn.addEventListener("click", downloadCurrentReportPDF);
$("backBtn").addEventListener("click", () => {
  $("verifyBanner").classList.add("hidden");
  history.replaceState(null, "", location.pathname);
  goToPage("searchPage");
});

// ============ QR যাচাই ============
// লিংকে ?verify=সিরিয়াল (বা ?class=..&roll=..) থাকলে শীট থেকে আসল মার্কশিট খুঁজে দেখায়
function handleVerifyLink(){
  const q = new URLSearchParams(location.search);
  const serial = (q.get("verify") || "").trim();
  const cls = (q.get("class") || "").trim(), roll = (q.get("roll") || "").trim();
  if(!serial && !(cls && roll)) return;
  if(!resultsOpen()){ statusMsg.textContent = notPublishedMsg(); goToPage("searchPage"); return; }

  const match = serial
    ? allRows.find(r => getSerialNo(r).toLowerCase() === serial.toLowerCase())
    : allRows.find(r => norm(r["class"]) === norm(cls) && r["roll"] === roll);
  const banner = $("verifyBanner");

  if(!match){
    statusMsg.textContent = isBn()
      ? `⚠️ ${serial ? "এই সিরিয়াল নম্বরের (" + serial + ")" : "এই শ্রেণী ও রোলের"} কোনো মার্কশিট পাওয়া যায়নি। মার্কশিটটি আসল কিনা স্কুলে যোগাযোগ করে নিশ্চিত হোন।`
      : `⚠️ No mark sheet found for ${serial ? "this serial number (" + serial + ")" : "this class and roll"}. Please contact the school to confirm whether the mark sheet is genuine.`;
    goToPage("searchPage");
    return;
  }

  currentRow = match;
  reportContainer.innerHTML = buildReportCardHTML(match);
  banner.innerHTML = isBn()
    ? `✅ <b>যাচাই করা হয়েছে:</b> এটি স্কুলের ওয়েবসাইটে সংরক্ষিত আসল ফলাফল${serial ? " (মার্কশিট নং " + serial + ")" : ""}। আপনার হাতের মার্কশিটের নাম, নম্বর ও জিপিএ নিচের সাথে মিলিয়ে দেখুন — না মিললে মার্কশিটটি পরিবর্তিত বা জাল।`
    : `✅ <b>Verified:</b> This is the original result stored on the school website${serial ? " (mark sheet no. " + serial + ")" : ""}. Compare the name, marks and GPA on your mark sheet with the one below — if they do not match, the mark sheet has been altered or is fake.`;
  banner.classList.remove("hidden");
  goToPage("resultPage");
  fitReportsToA4(reportContainer);
}
viewRoutineBtn.addEventListener("click", () => { routineContainer.innerHTML = buildRoutineHTML(); goToPage("routinePage"); });
routineBackBtn.addEventListener("click", () => goToPage("searchPage"));
routinePrintBtn.addEventListener("click", () => window.print());
adminBackBtn.addEventListener("click", () => { history.replaceState(null, "", location.pathname); goToPage("searchPage"); });
adminLoginBtn.addEventListener("click", adminLoginCheck);
adminPassword.addEventListener("keydown", e => { if(e.key === "Enter") adminLoginCheck(); });
adminPrintBtn.addEventListener("click", adminPrintAll);
$("adminSearchBtn").addEventListener("click", () => {
  history.replaceState(null, "", location.pathname);
  goToPage("searchPage");
});
// আগে লগইন করা থাকলে (এই ট্যাবে) এডমিন প্যানেল সরাসরি খোলা থাকবে
if(isAdminSession()){ adminLogin.classList.add("hidden"); adminControls.classList.remove("hidden"); }
showPublishState();

// গোপন এডমিন এন্ট্রি: URL-এর শেষে #admin
function checkSecretAdminEntry(){ if(location.hash === "#admin") goToPage("adminPage"); }
window.addEventListener("hashchange", checkSecretAdminEntry);
checkSecretAdminEntry();


// ============ স্থির লেখা ভাষা অনুযায়ী বদলানো ============
function applyLanguage(){
  const bn = isBn();
  document.documentElement.lang = bn ? "bn" : "en";
  document.title = bn ? "সততা প্রি-ক্যাডেট স্কুল | ফলাফল পোর্টাল" : "Sotota Pre-Cadet School | Result Portal";
  const btn = $("langToggleBtn");
  if(btn) btn.textContent = bn ? "English" : "বাংলা";
  const set = (id, html) => { const el = $(id); if(el) el.innerHTML = html; };
  set("heroTitle", schoolName());
  set("heroAddr", schoolAddress());
  set("heroSub", bn ? "পরীক্ষা - ফলাফল প্রকাশনা পোর্টাল" : "Exam Result Publication Portal");
  set("tickerBadge", bn ? "📢 নোটিশঃ" : "📢 Notice:");
  set("tickerText", bn
    ? "📢 সততা প্রি-ক্যাডেট স্কুলের ৩য় সেমিস্টার পরীক্ষার ফলাফল প্রকাশিত হয়েছে। 🎓🚧 সততা প্রি-ক্যাডেট স্কুলে ২০২৭ শিক্ষাবর্ষে ভর্তি চলছে! আমাদের ওয়েবসাইটটি বর্তমানে টেস্টিং ও উন্নয়নের পর্যায়ে রয়েছে। ভর্তি সংক্রান্ত যেকোনো তথ্যের জন্য সরাসরি বিদ্যালয়ে যোগাযোগ করুন। ধন্যবাদ।"
    : "📢 The 3rd semester exam result of Sotota Pre-Cadet School has been published. 🎓🚧 Admission is open for the 2027 academic year! Our website is currently in testing and development. For admission information, please contact the school directly. Thank you.");
  set("searchTitle", `<span class="star">★</span> ${bn ? "ফলাফল অনুসন্ধান করুন" : "Search Result"}`);
  set("classLabel", bn ? "শ্রেণী নির্বাচন করুন" : "Select Class");
  set("rollLabel", bn ? "রোল নম্বর" : "Roll Number");
  rollInput.placeholder = bn ? "যেমনঃ ২" : "e.g. 2";
  searchBtn.innerHTML = `<span class="icon">🔍</span> ${bn ? "ফলাফল দেখুন" : "View Result"}`;
  viewRoutineBtn.innerHTML = `<span class="icon">📅</span> ${bn ? "পরীক্ষার রুটিন দেখুন" : "View Exam Routine"}`;
  set("footerText", bn ? "© ২০২৬ সততা প্রি-ক্যাডেট স্কুল — সকল অধিকার সংরক্ষিত" : "© 2026 Sotota Pre-Cadet School — All rights reserved");
  set("devByText", bn ? "তৈরি করেছেন" : "Developed by");
  set("backBtn", bn ? "← আবার খুঁজুন" : "← Search again");
  downloadBtn.innerHTML = bn ? "⬇️ ডাউনলোড করুন (পিডিএফ)" : "⬇️ Download (PDF)";
  printBtn.innerHTML = bn ? "🖨️ প্রিন্ট করুন" : "🖨️ Print";
  set("routineBackBtn", bn ? "← মূল পেইজে ফিরে যান" : "← Back to home page");
  routinePrintBtn.innerHTML = bn ? "🖨️ প্রিন্ট করুন" : "🖨️ Print";
  set("adminBackBtn", bn ? "← মূল পেইজে ফিরে যান" : "← Back to home page");
  set("adminLoginTitle", bn ? "🔒 এডমিন লগইন" : "🔒 Admin Login");
  set("adminPassLabel", bn ? "পাসওয়ার্ড দিন" : "Enter password");
  adminPassword.placeholder = bn ? "পাসওয়ার্ড" : "Password";
  adminLoginBtn.innerHTML = `<span class="icon">🔑</span> ${bn ? "প্রবেশ করুন" : "Log in"}`;
  set("adminPrintTitle", bn ? "🖨️ সব মার্কশিট প্রিন্ট করুন" : "🖨️ Print All Mark Sheets");
  set("adminClassLabel", bn ? "শ্রেণী নির্বাচন করুন" : "Select Class");
  set("modeColorText", bn ? "রঙিন" : "Color");
  set("modeBwText", bn ? "সাদা-কালো" : "Black & white");
  adminPrintBtn.innerHTML = `<span class="icon">🖨️</span> ${bn ? "মার্কশিট তৈরি করুন" : "Create Mark Sheets"}`;
  $("adminSearchBtn").innerHTML = `<span class="icon">🔍</span> ${bn ? "একজনের রেজাল্ট দেখুন (প্রিভিউ)" : "View One Result (Preview)"}`;
  // ড্রপডাউন আবার সাজানো (আগের পছন্দ ঠিক রেখে)
  if(allRows.length){
    const v1 = classSelect.value, v2 = adminClassSelect.value;
    populateClasses(classSelect);
    populateClasses(adminClassSelect, true);
    classSelect.value = v1; adminClassSelect.value = v2;
  }
  // খোলা মার্কশিট / রুটিন নতুন ভাষায় আবার তৈরি
  if(currentRow && reportContainer.innerHTML){
    reportContainer.innerHTML = buildReportCardHTML(currentRow);
    fitReportsToA4(reportContainer);
  }
  if(routineContainer.innerHTML) routineContainer.innerHTML = buildRoutineHTML();
  if(window._lastAdminRows && adminPrintArea.innerHTML){ adminPrintArea.innerHTML = window._lastAdminRows.map(r => `<div class="print-page">${buildReportCardHTML(r)}</div>`).join(""); fitReportsToA4(adminPrintArea); }
  showPublishState();
}
const langToggleBtn = $("langToggleBtn");
if(langToggleBtn) langToggleBtn.addEventListener("click", () => {
  LANG = isBn() ? "en" : "bn";
  try{ localStorage.setItem("sotota_lang", LANG); }catch(e){}
  applyLanguage();
});
applyLanguage();

loadData();

// রুটিন হ্যাশ এন্ট্রি (portal.html#routine)
function showRoutine(){ routineContainer.innerHTML = buildRoutineHTML(); goToPage("routinePage"); }
function currentHash(){ return (location.hash || "").trim().toLowerCase(); }
function checkRoutineEntry(){ if(currentHash() === "#routine") showRoutine(); }
window.addEventListener("hashchange", checkRoutineEntry);
checkRoutineEntry();

// ============ অ্যাপ ইন্সটল (PWA) ============
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault(); deferredInstall = e; $("installBtn").classList.remove("hidden");
});
$("installBtn").addEventListener("click", async () => {
  if(!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  $("installBtn").classList.add("hidden");
});
window.addEventListener("appinstalled", () => $("installBtn").classList.add("hidden"));
// iPhone/iPad (Safari) এ ইন্সটল বাটন নেই — তাই নির্দেশনা দেখাবে (অ্যাপ হিসেবে খোলা থাকলে দেখাবে না)
const isStandalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
if(/iphone|ipad|ipod/i.test(navigator.userAgent) && !isStandalone) $("iosHint").classList.remove("hidden");
if("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));



// ================================================================
// প্রত্যয়নপত্র ও সার্টিফিকেট (এডমিন প্যানেল) — A4 landscape, শুধু CERT_CLASSES-এর ক্লাসের জন্য
// ================================================================
function certCfg(){
  return {
    classes: typeof CERT_CLASSES !== "undefined" ? CERT_CLASSES : {},
    year:    typeof CERT_YEAR !== "undefined" ? CERT_YEAR : String(new Date().getFullYear()),
    date:    typeof CERT_DATE !== "undefined" ? CERT_DATE : "",
    ptPre:   typeof TESTIMONIAL_PREFIX !== "undefined" ? TESTIMONIAL_PREFIX : "PT",
    ctPre:   typeof CERTIFICATE_PREFIX !== "undefined" ? CERTIFICATE_PREFIX : "CT"
  };
}
// ক্লাস চালু থাকলে তার বাংলা নাম (যেমন "পঞ্চম"), না থাকলে null
function certClassLabel(cls){
  const m = certCfg().classes;
  const key = Object.keys(m).find(k => norm(k) === norm(cls) || classCode(k) === classCode(cls));
  return key ? m[key] : null;
}
function cleanVal(v){
  const t = String(v || "").trim();
  return !t || /^(n\/?a|na|-|—|null|undefined)$/i.test(t) ? "" : t;
}
function fld(v, mm){ return `<span class="fld" style="min-width:${mm || 30}mm">${v || "&nbsp;"}</span>`; }
function docSerial(row, prefix){
  return prefix + classCode(row["class"]) + certCfg().year + String(row["roll"] || "").trim().padStart(3, "0");
}
function docDate(){
  const c = certCfg().date;
  if(c) return c;
  const n = new Date();
  return `${toBnDigits(n.getDate())} ${BN_MONTHS[n.getMonth()]} ${toBnDigits(n.getFullYear())}`;
}
function studentFields(row){
  return {
    name:   row["name"] || "",
    father: cleanVal(row["father's name"] || row["fathers name"] || row["father name"] || row["father"]),
    mother: cleanVal(row["mother's name"] || row["mothers name"] || row["mother name"] || row["mother"]),
    dob:    cleanVal(row["dob"] || row["date of birth"]),
    roll:   cleanVal(row["roll"]),
    session: cleanVal(row["session"]) || certCfg().year,
    label:  certClassLabel(row["class"]) || row["class"] || ""
  };
}
function docLogo(){ return typeof SCHOOL_LOGO !== "undefined" ? SCHOOL_LOGO : "logo.png"; }
function docSigns(row){
  return `
    <div class="doc-sign">
      <div>${signImg(getTeacherSign(row), "doc-sign-img")}<span class="doc-sign-line">শ্রেণি শিক্ষক</span></div>
      <div>${signImg(typeof PRINCIPAL_SIGN !== "undefined" ? PRINCIPAL_SIGN : "", "doc-sign-img")}<span class="doc-sign-line">অধ্যক্ষ</span></div>
    </div>`;
}
function docHeader(){
  return `
    <img class="doc-logo" src="${docLogo()}" alt="" onerror="this.style.display='none'">
    <h2 class="doc-school">${SCHOOL_INFO.name}</h2>
    <p class="doc-addr">${SCHOOL_INFO.address}</p>
    <p class="doc-addr">স্থাপিতঃ ${toBnDigits(SCHOOL_INFO.established)} ইং${SCHOOL_INFO.phone ? " &nbsp;|&nbsp; যোগাযোগঃ " + SCHOOL_INFO.phone : ""}</p>`;
}

function testimonialHTML(row){
  const f = studentFields(row);
  return `
  <div class="doc-page doc-testimonial"><div class="doc-border"><div class="doc-inner">
    <div class="doc-head">${docHeader()}</div>
    <div class="doc-meta">
      <span>সিরিয়াল নং- <b>${docSerial(row, certCfg().ptPre)}</b></span>
      <span class="doc-badge">প্রত্যয়নপত্র</span>
      <span>তারিখ : <b>${docDate()}</b></span>
    </div>
    <div class="doc-body">
      <p>এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, নাম ${fld(f.name, 150)}</p>
      <p>পিতা : ${fld(f.father, 100)} &nbsp;&nbsp; মাতা : ${fld(f.mother, 100)}</p>
      <p>জন্ম তারিখ : ${fld(f.dob, 45)} &nbsp; রোল নং : ${fld(f.roll, 18)} &nbsp; এই বিদ্যালয়ে ${fld(f.session, 20)} শিক্ষাবর্ষে ${fld(f.label, 24)} শ্রেণিতে অধ্যয়ন করেছে। তার ${fld(f.label, 24)} শ্রেণির শিখন মূল্যায়ন সন্তোষজনক।</p>
      <p class="doc-wish">আমি তার সর্বাঙ্গীণ সাফল্য কামনা করি।</p>
    </div>
    ${docSigns(row)}
  </div></div></div>`;
}

function certificateHTML(row){
  const f = studentFields(row);
  return `
  <div class="doc-page doc-cert"><div class="doc-border"><div class="doc-inner">
    <i class="doc-corner tl"></i><i class="doc-corner tr"></i><i class="doc-corner bl"></i><i class="doc-corner br"></i>
    <div class="doc-head">${docHeader()}</div>
    <div class="doc-meta">
      <span>সিরিয়াল নং- <b>${docSerial(row, certCfg().ctPre)}</b></span>
      <span class="doc-badge cert-badge">সনদপত্র</span>
      <span>তারিখ : <b>${docDate()}</b></span>
    </div>
    <div class="doc-body cert-body">
      <p class="cert-sub">${f.label} শ্রেণি সমাপনী সনদ</p>
      <p>এই মর্মে সনদ প্রদান করা যাচ্ছে যে,</p>
      <p class="cert-name">${f.name || "&nbsp;"}</p>
      <p>পিতা : ${fld(f.father, 70)} &nbsp; মাতা : ${fld(f.mother, 70)} &nbsp; রোল নং : ${fld(f.roll, 14)}</p>
      <p>${SCHOOL_INFO.name} হতে ${fld(f.session, 20)} শিক্ষাবর্ষে ${f.label} শ্রেণির পাঠ্যক্রম সফলভাবে সম্পন্ন করেছে।</p>
      <p class="doc-wish">আমরা তার উজ্জ্বল ভবিষ্যৎ ও সর্বাঙ্গীণ সাফল্য কামনা করি।</p>
    </div>
    ${docSigns(row)}
  </div></div></div>`;
}

// ---- এডমিন প্যানেলের ড্রপডাউন ----
function certRowsFor(cls){
  return allRows.filter(r => norm(r["class"]) === norm(cls))
    .sort((a, b) => (parseInt(a["roll"], 10) || 0) - (parseInt(b["roll"], 10) || 0));
}
function refreshCertAdmin(){
  const sel = $("certClassSelect");
  if(!sel) return;
  const classes = [...new Set(allRows.map(r => r["class"]).filter(Boolean))].filter(c => certClassLabel(c));
  const prev = sel.value;
  sel.innerHTML = classes.length ? classes.map(c => `<option value="${c}">${c}</option>`).join("")
                                 : `<option value="">⚠️ কোনো ক্লাস মিলছে না</option>`;
  const note = $("certStatusMsg");
  if(note){
    const all = [...new Set(allRows.map(r => r["class"]).filter(Boolean))];
    if(!allRows.length) note.textContent = "⏳ শীটের ডেটা এখনো লোড হয়নি — একটু অপেক্ষা করে পেইজ রিফ্রেশ করুন।";
    else if(!classes.length) note.textContent = "⚠️ config.js এর CERT_CLASSES এর সাথে শীটের ক্লাসের নাম মিলছে না। শীটে আছে: " + all.join(", ");
    else note.textContent = "";
  }
  if(prev && classes.includes(prev)) sel.value = prev;
  refreshCertStudents();
}
function refreshCertStudents(){
  const sel = $("certStudentSelect"), cls = $("certClassSelect").value;
  const prev = sel.value;
  sel.innerHTML = `<option value="__all__">সব শিক্ষার্থী</option>` +
    certRowsFor(cls).map(r => `<option value="${r["roll"]}">${r["roll"]} — ${r["name"] || ""}</option>`).join("");
  if(prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
}

function certPrintAll(){
  const msg = $("certStatusMsg");
  try{ certPrintAllInner(msg); }catch(err){ msg.textContent = "⚠️ সমস্যা হয়েছে: " + err.message; }
}
function certPrintAllInner(msg){
  const cls = $("certClassSelect").value, roll = $("certStudentSelect").value, type = $("certTypeSelect").value;
  if(!cls){ msg.textContent = "অনুগ্রহ করে শ্রেণী নির্বাচন করুন"; return; }
  let rows = certRowsFor(cls);
  if(roll !== "__all__") rows = rows.filter(r => r["roll"] === roll);
  if(!rows.length){ msg.textContent = "কোনো শিক্ষার্থী পাওয়া যায়নি"; return; }

  const pages = [];
  rows.forEach(r => {
    if(type === "both" || type === "testimonial") pages.push(testimonialHTML(r));
    if(type === "both" || type === "certificate") pages.push(certificateHTML(r));
  });
  adminPrintArea.classList.remove("grayscale-print");
  adminPrintArea.innerHTML = pages.map(p => `<div class="print-page doc-landscape"><div class="doc-frame">${p}</div></div>`).join("");
  msg.innerHTML = `${toBnDigits(pages.length)} টি পেইজ তৈরি হয়েছে — প্রিন্ট ডায়ালগ খুলছে... (প্রিন্টে Landscape ও Margins "None" রাখবেন)`;

  // শুধু এই প্রিন্টের জন্য পেইজ আড়াআড়ি (landscape) করা হচ্ছে
  let st = document.getElementById("landscapeStyle");
  if(!st){ st = document.createElement("style"); st.id = "landscapeStyle"; document.head.appendChild(st); }
  st.textContent = "@page{size:A4 landscape;margin:0}";
  setTimeout(() => window.print(), 400);
}
window.addEventListener("afterprint", () => { const st = document.getElementById("landscapeStyle"); if(st) st.remove(); });
if($("certClassSelect")) $("certClassSelect").addEventListener("change", refreshCertStudents);
if($("certPrintBtn")) $("certPrintBtn").addEventListener("click", certPrintAll);
else console.warn("portal.html পুরনো — প্রত্যয়নপত্রের অংশ নেই। নতুন portal.html বসান।");
