import fs from 'node:fs/promises';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const ROOT = 'C:/Users/ELCOT/.gemini/antigravity/scratch/sjctni-cs-chatbot';
const EXTRACTED_DIR = path.join(ROOT, 'extracted_pdfs');
const SOURCE_LATEST = path.join(ROOT, 'source-data/latest/SJC_CS_Chatbot_Data');
const SOURCE_FIRST = path.join(ROOT, 'source-data/SJC_CS_Chatbot_Data');
const SOURCE_HTML_CS = path.join(ROOT, "source-data/St.Joseph's College (Autonomous).html");
const SOURCE_HTML_HOME = path.join(ROOT, "source-data/St.Joseph's College (Autonomous) 1.html");

/**
 * Known CS faculty profile PDFs with clean metadata verified from extracted text.
 * Additional info (qualifications, experience, publications, awards, full CV) is
 * extracted directly from each PDF's text.
 */
const FACULTY_META = {
  'F12CS15.pdf': {
    name: 'Dr. S. Britto Ramesh Kumar',
    gender: 'Male',
    designation: 'Associate Professor & Head (HOD), Director of AICTE Programmes',
    qualifications: 'M.C.A., M.Phil., Ph.D.',
    emails: ['brittorameshkumar_cs1@mail.sjctni.edu', 'brittork@gmail.com'],
    phones: ['+91-9894058416', '0431-4226392'],
    isHod: true,
    hasPhd: true,
    hasNet: false,
    hasSet: false,
    isPhdGuide: true,
    isMphilAdvisor: true,
    experienceYears: '23+',
    specialization: 'Software Architecture, Mobile Applications & Web Services, Information Security, Cloud & ML',
    phdCompleted: 13,
    phdGuiding: 4,
    mphilGuided: 17,
    phdScholars: [
      { name: 'Dr. M. Kasturi', gender: 'Female', mode: 'PT', vivaDate: '06.06.2017' },
      { name: 'Dr. P. Meenakshi Sundari', gender: 'Female', mode: 'PT', vivaDate: '08.11.2017' },
      { name: 'Dr. S. Thiraviya Regina Rajam', gender: 'Female', mode: 'FT', vivaDate: '02.02.2018' },
      { name: 'Dr. I. Carol', gender: 'Unspecified', mode: 'FT', vivaDate: '03.04.2018' },
      { name: 'Dr. P. Joseph Charles', gender: 'Male', mode: 'PT', vivaDate: '11.09.2018' },
      { name: 'Dr. A. Angel Preethi', gender: 'Female', mode: 'PT', vivaDate: '30.07.2020' },
      { name: 'Dr. George Gabriel Richard Roy', gender: 'Male', mode: 'PT', vivaDate: '24.12.2020' },
      { name: 'Dr. B. Rex Cyril', gender: 'Male', mode: 'PT', vivaDate: '30.03.2021' },
      { name: 'Dr. A. Beatrice Dorothy', gender: 'Female', mode: 'FT', vivaDate: '07.05.2021' },
      { name: 'Dr. J. Antony John Prabu', gender: 'Male', mode: 'PT', vivaDate: '23.07.2021' },
      { name: 'Dr. J. Vimal Rosy', gender: 'Female', mode: 'PT', vivaDate: '13.09.2023' },
      { name: 'Dr. A. Bhuvaneshwari', gender: 'Female', mode: 'FT', vivaDate: '22.12.2023' },
      { name: 'Dr. A. Sagaya Priya', gender: 'Female', mode: 'FT', vivaDate: '08.05.2025' },
    ],
  },
  'F12CS01.pdf': {
    name: 'Dr. A. Vimal Jerald',
    gender: 'Male',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'M.C.A., (NET), M.B.A., M.Phil., PGDBI., M.Sc. (Psychology), Ph.D.',
    emails: ['vimaljerald_cs2@mail.sjctni.edu'],
    phones: ['+91-9698111008'],
    hasPhd: true,
    hasNet: true,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    experienceYears: '14+',
    specialization: 'Internet of Things (IoT), Software Engineering, Programming',
  },
  'T01CS26.pdf': {
    name: 'Dr. A. Aloysius',
    gender: 'Male',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'M.Sc., M.Phil., PGDMCH., SET., Ph.D.',
    emails: ['aloysius_cs1@mail.sjctni.edu', 'aloysius1972@gmail.com'],
    phones: ['+91-9443399227', '+91-9080794561'],
    hasPhd: true,
    hasNet: false,
    hasSet: true,
    isPhdGuide: true,
    isMphilAdvisor: true,
    experienceYears: '23',
    specialization: 'Deep Learning, Machine Learning, IoT, Blockchain, Cloud Computing, Big Data, Cognitive Aspects in Programming',
    phdCompleted: 8,
    phdGuiding: 4,
    mphilGuided: 20,
  },
  'T01CS08.pdf': {
    name: 'Dr. P. Joseph Charles',
    gender: 'Male',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'B.Sc., M.Sc., M.Phil., Ph.D.',
    emails: ['josephcharles_cs1@mail.sjctni.edu', 'hedrpjcharles@gmail.com'],
    phones: ['+91-9443281372'],
    hasPhd: true,
    hasNet: false,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: true,
    experienceYears: '21+',
    specialization: 'Context-Aware Mobile Web Services, Operating Systems, Cloud Security',
  },
  'T01CS12.pdf': {
    name: 'Rev. Dr. S. Arul Oli SJ',
    gender: 'Male',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'M.Sc. (C.S.), Ph.D., M.B.A.',
    emails: ['aruloli_cs1@mail.sjctni.edu', 'arulolisj@gmail.com'],
    phones: ['+91-9442396158'],
    hasPhd: true,
    hasNet: false,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    experienceYears: '8',
    specialization: 'Cloud Computing Security',
  },
  'T05CS09.pdf': {
    name: 'Dr. V. Jude Nirmal',
    gender: 'Male',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'M.Sc. (Gold Medal), SET, NET, Ph.D.',
    emails: ['judenirmal_cs1@mail.sjctni.edu'],
    phones: ['+91-9442642144'],
    hasPhd: true,
    hasNet: true,
    hasSet: true,
    isPhdGuide: true,
    isMphilAdvisor: false,
    experienceYears: '18',
    specialization: 'Database Systems, Data Analytics, Machine Learning',
    phdCompleted: 0,
    phdGuiding: 2,
  },
  'T10CS22.pdf': {
    name: 'Dr. J. Antony John Prabu',
    gender: 'Male',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'M.C.A., MCTS., M.Phil., Ph.D.',
    emails: ['antonyjohnprabu_cs2@mail.sjctni.edu', 'ajp.trichy@gmail.com'],
    phones: ['+91-9789559021'],
    hasPhd: true,
    hasNet: false,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    experienceYears: '14+',
    specialization: 'Cloud Data Transactions, Web Development Technologies',
  },
  'T10CS23.pdf': {
    name: 'Dr. K. Maheswaran',
    gender: 'Male',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'M.C.A., M.Phil., M.Sc. (Maths), SET, Ph.D.',
    emails: ['profakmsjc@gmail.com'],
    phones: ['+91-7402525066', '+91-9865244291'],
    hasPhd: true,
    hasNet: false,
    hasSet: true,
    isPhdGuide: false,
    isMphilAdvisor: true,
    experienceYears: '14+',
    specialization: 'Software Metrics, Automata Theory, Graph Theory, Data Analysis using Python',
    mphilGuided: 13,
    mphilScholars: [
      { name: 'Soosai Raj', gender: 'Male', regNo: '13MCS137', year: '2014' },
      { name: 'R. Kowsalya', gender: 'Female', regNo: '14MCS137', year: '2015' },
      { name: 'P. Kavitha', gender: 'Female', regNo: '14MCS122', year: '2015' },
      { name: 'R. Ranjani', gender: 'Female', regNo: '14MCS126', year: '2015' },
      { name: 'A. Raja Prabhu', gender: 'Male', regNo: '15MCS103', year: '2016' },
      { name: 'M. Ragul', gender: 'Male', regNo: '15MCS108', year: '2016' },
      { name: 'J. Balasundari', gender: 'Female', regNo: '15MCS137', year: '2016' },
      { name: 'Syed Tanzeel Rabani', gender: 'Male', regNo: '16MCS122', year: '2017' },
      { name: 'S. Gayathri', gender: 'Female', regNo: '16MCS120', year: '2017' },
      { name: 'Satiya Priya', gender: 'Female', regNo: '16MCS117', year: '2017' },
      { name: 'P. Lincy Adaikala Jothy', gender: 'Female', regNo: '17MCS123', year: '2018' },
      { name: 'J. Johnsy', gender: 'Female', regNo: '17MCS107', year: '2018' },
      { name: 'Preethi Jeralinhilda', gender: 'Female', regNo: '19MCS105', year: '2020' },
    ],
  },
  'T19CS01.pdf': {
    name: 'Rev. Dr. S. Santiago SJ',
    gender: 'Male',
    designation: 'Assistant Professor of Computer Science',
    qualifications: 'M.A. (Philosophy), M.Sc. (CS), SET, Ph.D.',
    emails: ['ssantiagosj@gmail.com'],
    phones: ['+91-9688441591'],
    hasPhd: true,
    hasNet: false,
    hasSet: true,
    isPhdGuide: false,
    isMphilAdvisor: false,
    experienceYears: '7+',
    specialization: 'Internet of Things (IoT), Artificial Intelligence, Networking, ERP',
  },
  'T21CS52.pdf': {
    name: 'Dr. S. Sathyapriya',
    gender: 'Female',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'B.Sc., M.Sc. (Gold Medalist), M.Phil., Ph.D.',
    emails: ['sathyapriya2822@gmail.com'],
    phones: ['+91-9994033751'],
    hasPhd: true,
    hasNet: false,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    experienceYears: '2.5+',
    specialization: 'Big Data, Internet of Things (IoT), Data Mining, Data Analytics',
  },
  'T22DS01.pdf': {
    name: 'Dr. K. Subash',
    gender: 'Male',
    designation: 'Faculty / Research Scholar, Department of Computer Science',
    qualifications: 'B.Sc., M.Sc., M.Phil., Ph.D.',
    emails: ['Subashkaruna94@gmail.com'],
    phones: ['+91-9524118879', '+91-8675205917'],
    hasPhd: true,
    hasNet: false,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    specialization: 'Internet of Things (IoT), Quality of Service, Cloud Computing',
  },
  'T24CS02.pdf': {
    name: 'P. Lekka',
    gender: 'Female',
    designation: 'Assistant Professor (NET Qualified)',
    qualifications: 'B.C.A., M.C.A., UGC NET (June 2024)',
    emails: ['lekkasree85@gmail.com'],
    phones: ['+91-7598001419'],
    hasPhd: false,
    hasNet: true,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    specialization: 'Web Technologies (PHP, ASP.NET), SQL, Linux',
  },
  'F12CY48.pdf': {
    name: 'S. Thulasi Bharathi',
    gender: 'Female',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'B.Sc. (Physics), M.Sc. (CS), M.Phil. (CS), UGC NET & JRF, Ph.D. (Pursuing)',
    emails: ['thulasibharathis@gmail.com'],
    phones: ['+91-8248400587'],
    hasPhd: false,
    hasNet: true,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    experienceYears: '13',
    specialization: 'Computer Science, ICT-based Education',
  },
  'F12IT91.pdf': {
    name: 'Dr. George Gabriel Richard Roy',
    gender: 'Male',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'B.C.A., M.C.A., M.Phil., Ph.D. (IoT with Blockchain)',
    emails: ['georgegrroy@gmail.com'],
    phones: ['+91-9994289769'],
    hasPhd: true,
    hasNet: false,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    experienceYears: '13+',
    specialization: 'IoT with Blockchain, Cloud & Security, Machine Learning',
  },
  'F13CS03.pdf': {
    name: 'Dr. A. Jenifer Jothi Mary',
    gender: 'Female',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'B.Sc., M.Sc., B.Ed., M.Phil., SET, Ph.D.',
    emails: ['ajenifer.jothi@gmail.com'],
    phones: ['+91-9940868638'],
    hasPhd: true,
    hasNet: false,
    hasSet: true,
    isPhdGuide: false,
    isMphilAdvisor: true,
    experienceYears: '11+',
    specialization: 'Computer Science, Research Methodology',
  },
  'F14CS99.pdf': {
    name: 'Dr. A. Angelpreethi',
    gender: 'Female',
    designation: 'Assistant Professor & NSS Programme Officer',
    qualifications: 'M.C.A., M.Phil., SET, Ph.D.',
    emails: ['angelpreethi.mca@gmail.com'],
    phones: ['+91-9578222116'],
    hasPhd: true,
    hasNet: false,
    hasSet: true,
    isPhdGuide: false,
    isMphilAdvisor: true,
    experienceYears: '10+',
    specialization: 'Big Data, Sentiment Analysis, Data Mining',
  },
  'F17CS01.pdf': {
    name: 'Sherine Dominick',
    gender: 'Female',
    designation: 'Faculty, Department of Computer Science',
    qualifications: 'B.Sc. (CS), M.Sc. (CS), M.Phil. (CS), M.A. (English)',
    emails: ['sherinedominick@gmail.com'],
    phones: ['+91-9698151469'],
    hasPhd: false,
    hasNet: false,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    specialization: 'Computer Science',
  },
  'F18CC01.pdf': {
    name: 'M. Venkatesh Saravanakumar',
    gender: 'Male',
    designation: 'Faculty, Department of Computer Science',
    qualifications: 'M.C.A., M.Phil., Ph.D. (Pursuing - Healthcare Big Data)',
    emails: ['venkatesh.srivi@gmail.com'],
    phones: ['+91-9442848574'],
    hasPhd: false,
    hasNet: false,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: true,
    experienceYears: '12+',
    specialization: 'Healthcare Big Data Analytics, IoT, Machine Learning',
    mphilGuided: 8,
  },
  'F21IT51.pdf': {
    name: 'M. Merla Agnes Mary',
    gender: 'Female',
    designation: 'Assistant Professor in Computer Science',
    qualifications: 'B.Sc., M.Sc., M.Phil., NET, (Ph.D. Pursuing)',
    emails: ['merlaraj10@gmail.com'],
    phones: ['+91-8489958421'],
    hasPhd: false,
    hasNet: true,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    specialization: 'Cloud Computing, IoT Security',
  },
  'F24CS02.pdf': {
    name: 'Dr. G. Arockia Sahaya Sheela',
    gender: 'Female',
    designation: 'Assistant Professor & Ph.D. Research Guide',
    qualifications: 'B.C.A., M.Sc., M.Phil., M.B.A., B.Ed., SET, Ph.D.',
    emails: ['gsr_sheeba@yahoo.co.in'],
    phones: ['+91-9842452595'],
    hasPhd: true,
    hasNet: false,
    hasSet: true,
    isPhdGuide: true,
    isMphilAdvisor: false,
    experienceYears: '18+',
    specialization: 'IoT Systems, Data Analytics, Security, Python & R Programming',
    phdCompleted: 0,
    phdGuiding: 4,
  },
  'F26CS53.pdf': {
    name: 'Dr. A. Janet Rajeswari',
    gender: 'Female',
    designation: 'Faculty, Department of Computer Science',
    qualifications: 'B.Sc. (CS), M.Sc. (IT), M.Phil. (CS), Ph.D.',
    emails: ['janetrajeswari@gmail.com'],
    phones: ['+91-9442211462', '+91-9443001462'],
    hasPhd: true,
    hasNet: false,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    specialization: 'Personalized Web Recommender Systems, Algorithms',
  },
  'S25CS54.pdf': {
    name: 'I. Reshma Monica',
    gender: 'Female',
    designation: 'Assistant Professor in Computer Science (NET Qualified)',
    qualifications: 'B.Sc. (CS), M.Sc. (CS), B.Ed., UGC NET (CS)',
    emails: ['reshmamonica_cs2@mail.sjctni.edu', 'reshmamonica18@gmail.com'],
    phones: ['+91-9500756518'],
    hasPhd: false,
    hasNet: true,
    hasSet: false,
    isPhdGuide: false,
    isMphilAdvisor: false,
    specialization: 'Data Science with Python & AI, Computer Science',
  },
};

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

function splitIntoChunks(text, maxLen = 1300) {
  const clean = text.replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  const lines = clean.split('\n');
  const chunks = [];
  let buf = '';
  for (const line of lines) {
    if ((buf + '\n' + line).length > maxLen && buf.length > 200) {
      chunks.push(buf.trim());
      buf = line;
    } else {
      buf = buf ? buf + '\n' + line : line;
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks;
}

async function ensurePdfExtracted(pdfPath) {
  const name = path.basename(pdfPath);
  const outPath = path.join(EXTRACTED_DIR, name + '.json');
  try {
    return JSON.parse(await fs.readFile(outPath, 'utf8'));
  } catch {
    await fs.mkdir(EXTRACTED_DIR, { recursive: true });
    const data = new Uint8Array(await fs.readFile(pdfPath));
    const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
    const pages = [];
    let totalChars = 0;
    const maxPages = Math.min(doc.numPages, 250);
    for (let i = 1; i <= maxPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const lines = [];
      let curLine = [];
      let lastY = null;
      for (const item of content.items) {
        if (!item.str) continue;
        const y = item.transform ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
          if (curLine.length) lines.push(curLine.join(' ').replace(/\s+/g, ' ').trim());
          curLine = [];
        }
        curLine.push(item.str);
        if (y !== null) lastY = y;
      }
      if (curLine.length) lines.push(curLine.join(' ').replace(/\s+/g, ' ').trim());
      const pageStr = lines.filter(Boolean).join('\n');
      if (pageStr) {
        pages.push({ page: i, text: pageStr });
        totalChars += pageStr.length;
      }
    }
    const obj = { file: name, numPages: doc.numPages, totalChars, pages };
    await fs.writeFile(outPath, JSON.stringify(obj, null, 2), 'utf8');
    return obj;
  }
}

function extractFacultyHighlights(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const keywords = [
    'experience', 'specialization', 'research', 'interest', 'skill',
    'paper', 'publication', 'journal', 'scopus', 'award', 'project',
    'book', 'patent', 'resource person', 'guided', 'guid', 'net', 'set', 'ph.d', 'phd'
  ];
  const highlights = [];
  for (let i = 0; i < lines.length; i++) {
    const low = lines[i].toLowerCase();
    if (keywords.some(k => low.includes(k)) && lines[i].length > 10 && lines[i].length < 220) {
      highlights.push(lines[i]);
      if (highlights.length >= 14) break;
    }
  }
  return highlights;
}

function parseCsHtml(html) {
  // Extract Profile of the Department
  const profileMatch = html.match(/Profile of the Department<\/h4>([\s\S]*?)<\/div>/i);
  const profileText = profileMatch ? stripHtml(profileMatch[1]) : '';

  // Extract Distinguished Alumni
  const alumniBlock = html.match(/Distinguished Alumni of the Department[\s\S]*?(?=Placed in|<\/section>|<footer)/i);
  const alumni = [];
  if (alumniBlock) {
    const lines = stripHtml(alumniBlock[0])
      .split('\n')
      .map(s => s.trim())
      .filter(s => s && s !== 'Distinguished Alumni of the Department');
    for (let i = 0; i + 1 < lines.length; i += 2) {
      alumni.push({ name: lines[i], role: lines[i + 1] });
    }
  }

  // Extract Placement records cleanly using "Placed in ..." pattern
  const text = stripHtml(html);
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  const placements = [];
  const seen = new Set();
  for (let i = 0; i + 2 < lines.length; i++) {
    if (/^Placed in\s+/i.test(lines[i])) {
      const company = lines[i].replace(/^Placed in\s+/i, '').trim();
      const student = lines[i + 1];
      const progYear = lines[i + 2];
      const yearMatch = progYear.match(/\(([^)]+)\)/);
      const year = yearMatch ? yearMatch[1].trim() : 'Unknown';
      const key = `${student}|${company}|${year}`.toLowerCase();
      if (!seen.has(key) && student && progYear) {
        seen.add(key);
        placements.push({ student, company, programme: progYear, year });
      }
    }
  }

  // Extract CS Events Gallery items (<div class="single-event-text"><h5>...</h5>)
  const csEvents = [];
  for (const m of html.matchAll(/<div class="single-event-text">[\s\S]*?<h5[^>]*>([\s\S]*?)<\/h5>/gi)) {
    const clean = stripHtml(m[1]).replace(/\s+/g, ' ').trim();
    if (clean.length > 6 && !csEvents.includes(clean)) csEvents.push(clean);
  }

  // Extract Achievements (<div class="achim">...</div>)
  const achievements = [];
  for (const m of html.matchAll(/<div class="achim">([\s\S]*?)<\/div>/gi)) {
    const clean = stripHtml(m[1]).replace(/\s+/g, ' ').trim();
    if (clean.length > 10 && !achievements.includes(clean)) achievements.push(clean);
  }

  // Extract E-Content titles
  const ecMatch = html.match(/e-Content<\/h4>[\s\S]*?(?=Events Gallery)/i);
  const eContent = [];
  if (ecMatch) {
    const ecLines = stripHtml(ecMatch[0])
      .split('\n')
      .map(s => s.trim())
      .filter(s => s && s !== 'e-Content');
    for (const l of ecLines) {
      if (l.length > 4 && !eContent.includes(l)) eContent.push(l);
    }
  }

  return { profileText, alumni, placements, csEvents, achievements, eContent };
}

function parseDepartmentsMd(mdText) {
  const lines = mdText.split('\n').map(s => s.trim()).filter(Boolean);
  const depts = [];
  const start = lines.findIndex(l => l === '+');
  const end = lines.findIndex(l => l === 'GET IN TOUCH');
  const slice = lines.slice(start + 1, end > -1 ? end : lines.length);
  let i = 0;
  while (i < slice.length) {
    const name = slice[i];
    if (name === 'Read More') { i++; continue; }
    let descLines = [];
    i++;
    while (i < slice.length && slice[i] !== 'Read More') {
      descLines.push(slice[i]);
      i++;
    }
    if (slice[i] === 'Read More') i++;
    if (name && descLines.length) {
      depts.push({ name, description: descLines.join(' ').replace(/\s+/g, ' ').trim() });
    }
  }
  return depts;
}

function extractSyllabusPattern(pdfObj, label) {
  const introPages = [];
  const patternPages = [];
  for (const p of pdfObj.pages) {
    if (p.page >= 9 && p.page <= 12 && /Vision|Mission|Programme Educational Objectives|Programme Outcomes|Programme Specific/i.test(p.text)) {
      introPages.push(p.text);
    }
    if (p.page >= 11 && p.page <= 20 && /Programme Structure|PROGRAMME PATTERN|Course Details/i.test(p.text)) {
      patternPages.push(`[${label} - Page ${p.page}]\n${p.text}`);
    }
  }
  return { introPages, patternPages };
}

async function main() {
  const chunks = [];
  let chunkId = 1;
  const addChunk = (scope, category, title, source, text, keywords = '') => {
    const parts = splitIntoChunks(text, 1300);
    parts.forEach((part, idx) => {
      chunks.push({
        id: `c${chunkId++}`,
        scope,
        category,
        title: parts.length > 1 ? `${title} (${idx + 1}/${parts.length})` : title,
        source,
        keywords,
        text: part,
      });
    });
  };

  // 1. Parse CS HTML & Home MD
  const csHtml = await fs.readFile(SOURCE_HTML_CS, 'utf8');
  const csParsed = parseCsHtml(csHtml);
  const homeMd = await fs.readFile(path.join(SOURCE_FIRST, 'pages/1_St_Joseph_s_College__Autonomous.md'), 'utf8');
  const deptMd = await fs.readFile(path.join(SOURCE_LATEST, 'pages/02_Departments.md'), 'utf8');
  const departmentsList = parseDepartmentsMd(deptMd);

  addChunk(
    'cs',
    'CS Department Overview',
    'Department of Computer Science — Profile & History',
    'CS Department Profile (hishome.jsp?deptCode=CS&id=1)',
    csParsed.profileText
  );

  addChunk(
    'cs',
    'CS Events & Achievements',
    'CS Department Events Gallery & Achievements',
    'CS Department Profile',
    `Events Gallery:\n- ${csParsed.csEvents.join('\n- ')}\n\nAchievements:\n- ${csParsed.achievements.join('\n- ')}`
  );

  addChunk(
    'cs',
    'CS Alumni',
    'Distinguished Alumni of the Computer Science Department',
    'CS Department Profile',
    csParsed.alumni.map(a => `${a.name} — ${a.role}`).join('\n')
  );

  addChunk(
    'cs',
    'CS E-Content',
    'CS Department e-Content Materials',
    'CS Department Profile',
    `Available CS e-Content topics/modules:\n${csParsed.eContent.join('\n')}`
  );

  // Summarize placements by year & company and add searchable chunks
  const placementsByYear = {};
  for (const p of csParsed.placements) {
    if (!placementsByYear[p.year]) placementsByYear[p.year] = [];
    placementsByYear[p.year].push(p);
  }
  for (const [yr, list] of Object.entries(placementsByYear)) {
    const byComp = {};
    for (const item of list) {
      if (!byComp[item.company]) byComp[item.company] = [];
      byComp[item.company].push(`${item.student} (${item.programme})`);
    }
    const summaryText = `CS Department Placements (${yr}) — Total ${list.length} records:\n` +
      Object.entries(byComp).map(([comp, studs]) => `${comp}: ${studs.join(', ')}`).join('\n');
    addChunk('cs', 'CS Placements', `CS Placements — ${yr}`, 'CS Department Placements', summaryText, `placement placed ${yr}`);
  }

  // 2. Collect all PDFs from both latest and initial folders
  const allPdfFiles = new Map();
  for (const dir of [path.join(SOURCE_FIRST, 'pdfs'), path.join(SOURCE_LATEST, 'pdfs')]) {
    try {
      const files = await fs.readdir(dir);
      for (const f of files) {
        if (f.toLowerCase().endsWith('.pdf')) {
          allPdfFiles.set(f, path.join(dir, f));
        }
      }
    } catch {}
  }

  const facultyProfiles = [];
  const pdfInventory = [];
  let visionMissionText = '';
  let bsc2025Pattern = '';
  let mca2025Pattern = '';

  for (const [fileName, fullPath] of [...allPdfFiles.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const pdfObj = await ensurePdfExtracted(fullPath);
    pdfInventory.push({ file: fileName, pages: pdfObj.numPages, chars: pdfObj.totalChars });

    if (pdfObj.totalChars === 0) continue; // Scanned image-only PDF

    const joinedText = pdfObj.pages.map(p => p.text).join('\n\n');

    // A) Faculty Profile PDF
    if (FACULTY_META[fileName]) {
      const meta = FACULTY_META[fileName];
      const highlights = extractFacultyHighlights(joinedText);
      const profileRecord = {
        id: fileName.replace('.pdf', ''),
        file: fileName,
        ...meta,
        pages: pdfObj.numPages,
        highlights,
        snippet: joinedText.slice(0, 1200),
      };
      facultyProfiles.push(profileRecord);

      // Add every page of faculty PDF as searchable chunks tagged with faculty name
      for (const pg of pdfObj.pages) {
        addChunk(
          'cs',
          'CS Faculty Profile',
          `${meta.name} (${meta.designation}) — Page ${pg.page}`,
          fileName,
          `Faculty: ${meta.name}\nDesignation: ${meta.designation}\nQualifications: ${meta.qualifications}\nEmail: ${meta.emails.join(', ')}\nPhone: ${meta.phones.join(', ')}\n\n${pg.text}`,
          `${meta.name} faculty professor phd net set email phone publications research`
        );
      }
      continue;
    }

    // B) Current 2025 Syllabi (B.Sc CS & MCA)
    if (fileName === '2025_B_SC__COMPUTER_SCIENCE.pdf' || fileName === '2025_MCA.pdf') {
      const progLabel = fileName === '2025_B_SC__COMPUTER_SCIENCE.pdf' ? 'B.Sc. Computer Science (2025 LOCF Syllabus)' : 'MCA (2025 LOCF Syllabus)';
      const { introPages, patternPages } = extractSyllabusPattern(pdfObj, progLabel);
      if (fileName === '2025_B_SC__COMPUTER_SCIENCE.pdf') {
        visionMissionText = introPages.join('\n\n');
        bsc2025Pattern = patternPages.join('\n\n');
      } else {
        mca2025Pattern = patternPages.join('\n\n');
      }

      // Index all pages of 2025 syllabus — skipping heavy general Tamil/Hindi/French/Sanskrit language units to keep data.js fast & CS-focused, while keeping all pattern, OBE, CS core, allied, electives, and open electives!
      for (const pg of pdfObj.pages) {
        const isNonCsLanguageUnit = pg.page > 16 && /பொதுத்தமிழ்|அலகு -|Sanskrit|Hindi|French|General English/i.test(pg.text) && !/Computer|Programming|Python|Data|Database|Network|Software|Java|Operating|Algorithm/i.test(pg.text);
        if (isNonCsLanguageUnit) continue;
        addChunk(
          'cs',
          'CS Syllabus 2025',
          `${progLabel} — Page ${pg.page}`,
          fileName,
          pg.text,
          `${progLabel} syllabus curriculum subjects course code credits units`
        );
      }
      continue;
    }

    // C) 2023 Syllabi (keep first 25 pages = structure, course pattern, POs/PSOs + core course headers)
    if (fileName === '2023_B_Sc_Computer_Science.pdf' || fileName === '2023_MCA.pdf') {
      const progLabel = fileName === '2023_B_Sc_Computer_Science.pdf' ? 'B.Sc. Computer Science (2023 Syllabus)' : 'MCA (2023 Syllabus)';
      for (const pg of pdfObj.pages.slice(0, 22)) {
        addChunk('cs', 'CS Syllabus 2023', `${progLabel} — Page ${pg.page}`, fileName, pg.text, `${progLabel} syllabus 2023`);
      }
      continue;
    }

    // D) Older Syllabi (2007-2021): keep first 10 pages (programme structure & course list) so size stays optimal
    if (/^(2007|2010|2011|2012|2013|2014|2017|2020|2021)_/.test(fileName)) {
      for (const pg of pdfObj.pages.slice(0, 10)) {
        addChunk('cs', 'CS Historical Syllabus', `${fileName.replace('.pdf', '')} — Page ${pg.page}`, fileName, pg.text, 'syllabus old curriculum');
      }
      continue;
    }

    // E) CS Association, Endowment, UGC Final Report, E-Lecture Notes
    if (/^(Association_|cs\.pdf|FINALREPORT|F13CS03_ugcfinalreport|AC_|CMR_|KM_)/.test(fileName)) {
      const cat = fileName.startsWith('Association_') ? 'CS Association Activities'
        : fileName === 'cs.pdf' ? 'CS Endowment Lectures'
        : fileName.includes('FINALREPORT') || fileName.includes('ugcfinalreport') ? 'CS Research Project Report'
        : 'CS e-Lecture Notes';
      const pagesToKeep = fileName.startsWith('AC_') || fileName.startsWith('CMR_') || fileName.startsWith('KM_')
        ? pdfObj.pages.slice(0, 6) // Summary + key concepts of lecture slides
        : pdfObj.pages;
      for (const pg of pagesToKeep) {
        addChunk('cs', cat, `${fileName.replace('.pdf', '')} — Page ${pg.page}`, fileName, pg.text, cat);
      }
      continue;
    }

    // F) College-wide PDFs (Statutes & Ordinances, SJCRG Research Grants, Conferences, Brochures)
    const collegeCat = fileName.includes('Statutes') ? 'Academic Statutes & Regulations'
      : fileName.includes('SJCRG') ? 'SJC Research Grant (SJCRG 2026-27)'
      : 'College Events & Notices';
    for (const pg of pdfObj.pages) {
      addChunk('college', collegeCat, `${fileName.replace('.pdf', '')} — Page ${pg.page}`, fileName, pg.text, collegeCat);
    }
  }

  // 3. Parse College Homepage Markdown into clean structured sections
  const collegeChunks = [
    {
      title: 'College Overview, Accreditations & Contact',
      cat: 'College Profile',
      text: `St. Joseph's College (Autonomous), Tiruchirappalli - 620002, Tamil Nadu, India.
Established: 1844 (at Nagapattinam by the Fathers of Society of Jesus / The Jesuits); Shifted to Trichy: 1883; Affiliated to Bharathidasan University; Autonomous since 1978.
Motto: "Pro Bono et Vero" (for the Good and the True).
Accreditations & Recognition:
- NAAC Accredited at A++ Grade (IV Cycle)
- Special Heritage Status Awarded by UGC (The only Heritage College in Tamil Nadu)
- College with Potential for Excellence (CPE) by UGC
- DBT-STAR & DST-FIST Sponsored College
- 28th Rank in NIRF (and 25th Position in NIRF 2025 per Academic Calendar 2026-27)
Principal: Rev. Dr. M. Arockiasamy Xavier SJ
Controller of Examinations: Dr. K. Alex
Contact: Phone 0431-2700320 / 4226436 | Email: college@mail.sjctni.edu | Website: www.sjctni.edu`
    },
    {
      title: 'St. Joseph\'s College In Numbers & Library Stats',
      cat: 'College Statistics',
      text: `Key Numbers (College Homepage):
- Started: 1844 | Shifted to Trichy: 1883 | Autonomy: 1978
- 56 MoUs
- 18 UG Programmes | 18 PG Programmes | 13 M.Phil Programmes | 15 Ph.D Programmes
- 15 Research Departments | 121 Research Guides | 299 Researchers | 184 Ph.D Awarded (2013-2018)
- 42,000+ Registered Alumni/ae | 43 Illustrious Alumni/ae | 10,365 Lifetime Registered | 1,40,090+ Alumni/ae Visitors
- Arrupe Library (est. 1909): 1,68,273 Library Books | 209 Library Journals | 5,121 Rare Books | 22,012 Back Volumes
- Recent Milestones:
  * 2025: Introduced B.Sc. Biotechnology & B.Sc. Physical Education, Health Education and Sports
  * 2024: Introduced B.Com. Business Analytics, B.Com. Strategic Finance, B.Sc. Artificial Intelligence, M.Sc. Artificial Intelligence & M.Sc. Viscom
  * 2020: Introduced B.Com. Honours, M.Sc. Data Science and M.Sc. Counselling Psychology
  * 2019: Accredited with A++ Grade (4th Cycle) by NAAC`
    },
    {
      title: 'All Academic Departments at St. Joseph\'s College',
      cat: 'College Departments',
      text: `St. Joseph's College (Autonomous) has ${departmentsList.length} academic departments:\n` +
        departmentsList.map(d => `- ${d.name}: ${d.description}`).join('\n')
    }
  ];

  // Add remaining lines from homepage md (notices, upcoming events, December 2026 calendar, illustrious alumni, testimonials)
  const homeLines = homeMd.split('\n').map(s => s.trim()).filter(Boolean);
  const announcementsIdx = homeLines.findIndex(l => l === 'Announcements & Notices');
  const centersIdx = homeLines.findIndex(l => l === 'Centers and Institutes');
  const alumniIdx = homeLines.findIndex(l => l === '( 1973 - 76 )');
  const recruitersIdx = homeLines.findIndex(l => l === 'Our Recruiters');

  if (announcementsIdx > -1 && centersIdx > announcementsIdx) {
    addChunk('college', 'College Notices & Calendar', 'Announcements, Upcoming Events & December 2026 Calendar', 'sjctni.edu Homepage', homeLines.slice(announcementsIdx, centersIdx).join('\n'));
  }
  if (alumniIdx > -1 && recruitersIdx > alumniIdx) {
    addChunk('college', 'Illustrious Alumni', 'Illustrious Alumni of St. Joseph\'s College', 'sjctni.edu Homepage', homeLines.slice(alumniIdx + 1, recruitersIdx).join('\n'));
  }
  for (const c of collegeChunks) {
    addChunk('college', c.cat, c.title, 'College Data', c.text);
  }

  // Compute structured faculty & scholar summaries from verified records
  const maleFaculty = facultyProfiles.filter(f => f.gender === 'Male');
  const femaleFaculty = facultyProfiles.filter(f => f.gender === 'Female');
  const phdHolders = facultyProfiles.filter(f => f.hasPhd);
  const netQualified = facultyProfiles.filter(f => f.hasNet);
  const setQualified = facultyProfiles.filter(f => f.hasSet);
  const phdGuides = facultyProfiles.filter(f => f.isPhdGuide);
  const mphilAdvisors = facultyProfiles.filter(f => f.isMphilAdvisor);

  const phdCompletedTotal = facultyProfiles.reduce((s, f) => s + (f.phdCompleted || 0), 0);
  const phdGuidingTotal = facultyProfiles.reduce((s, f) => s + (f.phdGuiding || 0), 0);
  const mphilGuidedTotal = facultyProfiles.reduce((s, f) => s + (f.mphilGuided || 0), 0);

  const namedPhdScholars = facultyProfiles.flatMap(f => (f.phdScholars || []).map(s => ({ ...s, guide: f.name })));
  const namedMphilScholars = facultyProfiles.flatMap(f => (f.mphilScholars || []).map(s => ({ ...s, guide: f.name })));

  const facultySummary = {
    deptProfileTotal: 25,
    deptProfileAided: 11,
    deptProfileUnaided: 14,
    deptProfilePhdCount: 17,
    deptProfilePhdGuidesCount: 7,
    deptProfileNetCount: 4,
    deptProfileSetCount: 6,
    indexedProfilesCount: facultyProfiles.length,
    maleCount: maleFaculty.length,
    femaleCount: femaleFaculty.length,
    maleNames: maleFaculty.map(f => f.name),
    femaleNames: femaleFaculty.map(f => f.name),
    phdHoldersCount: phdHolders.length,
    netCount: netQualified.length,
    setCount: setQualified.length,
    phdGuidesCount: phdGuides.length,
    mphilAdvisorsCount: mphilAdvisors.length,
  };

  const scholarsSummary = {
    deptProfilePhdsProduced: 15,
    deptProfilePhdGuides: 7,
    cvPhdCompletedTotal: phdCompletedTotal,
    cvPhdGuidingTotal: phdGuidingTotal,
    cvMphilGuidedMinTotal: mphilGuidedTotal,
    namedPhdScholarsCount: namedPhdScholars.length,
    namedPhdMaleCount: namedPhdScholars.filter(s => s.gender === 'Male').length,
    namedPhdFemaleCount: namedPhdScholars.filter(s => s.gender === 'Female').length,
    namedPhdUnspecifiedCount: namedPhdScholars.filter(s => s.gender === 'Unspecified').length,
    namedPhdScholars,
    namedMphilScholarsCount: namedMphilScholars.length,
    namedMphilMaleCount: namedMphilScholars.filter(s => s.gender === 'Male').length,
    namedMphilFemaleCount: namedMphilScholars.filter(s => s.gender === 'Female').length,
    namedMphilScholars,
    guidesBreakdown: facultyProfiles
      .filter(f => f.isPhdGuide || f.isMphilAdvisor || f.phdCompleted || f.phdGuiding || f.mphilGuided)
      .map(f => ({
        name: f.name,
        phdCompleted: f.phdCompleted || 0,
        phdGuiding: f.phdGuiding || 0,
        mphilGuided: f.mphilGuided || 0,
        isPhdGuide: Boolean(f.isPhdGuide),
        isMphilAdvisor: Boolean(f.isMphilAdvisor),
      })),
  };

  addChunk(
    'cs',
    'CS Faculty Summary',
    'CS Department Faculty Strength, Gender (Male/Female), Aided/Unaided & Qualifications',
    '22 Faculty Profile PDFs & CS Department Profile',
    `Indexed CS Faculty Profiles: ${facultySummary.indexedProfilesCount} (${facultySummary.maleCount} Male, ${facultySummary.femaleCount} Female).\n` +
    `CS Department Profile page reports 25 total staff (11 Aided, 14 Unaided; 17 Ph.D. holders, 7 Ph.D. research guides, 4 NET and 6 SET qualified).\n` +
    `Among the ${facultySummary.indexedProfilesCount} uploaded faculty CVs: ${facultySummary.phdHoldersCount} Ph.D. holders, ${facultySummary.netCount} NET, ${facultySummary.setCount} SET, ${facultySummary.phdGuidesCount} Ph.D. guides, ${facultySummary.mphilAdvisorsCount} M.Phil. advisors.\n` +
    `Male Faculty (${facultySummary.maleCount}): ${facultySummary.maleNames.join(', ')}.\n` +
    `Female Faculty (${facultySummary.femaleCount}): ${facultySummary.femaleNames.join(', ')}.`,
    'total faculty male female men women gender aided unaided strength count'
  );

  addChunk(
    'cs',
    'CS Research Scholars Summary',
    'CS Department Ph.D. and M.Phil. Research Scholars Summary',
    'Faculty Profile PDFs & CS Department Profile',
    `CS Department Profile notes 15 Ph.Ds produced and 7 Ph.D. research guides.\n` +
    `Across uploaded faculty CVs: ${scholarsSummary.cvPhdCompletedTotal} Ph.D. scholars completed (13 under Dr. S. Britto Ramesh Kumar, 8 under Dr. A. Aloysius), ${scholarsSummary.cvPhdGuidingTotal} Ph.D. scholars currently guiding (4 Dr. Britto, 4 Dr. Aloysius, 4 Dr. G. Arockia Sahaya Sheela, 2 Dr. V. Jude Nirmal), and ${scholarsSummary.cvMphilGuidedMinTotal}+ M.Phil. scholars guided (20+ Dr. Aloysius, 17 Dr. Britto, 13 Dr. K. Maheswaran, 8 M. Venkatesh Saravanakumar).\n` +
    `Named Ph.D. scholars in CVs (${scholarsSummary.namedPhdScholarsCount} under Dr. Britto): ${scholarsSummary.namedPhdMaleCount} Male, ${scholarsSummary.namedPhdFemaleCount} Female, ${scholarsSummary.namedPhdUnspecifiedCount} unspecified.\n` +
    `Named M.Phil. scholars in CVs (${scholarsSummary.namedMphilScholarsCount} under Dr. Maheswaran): ${scholarsSummary.namedMphilMaleCount} Male, ${scholarsSummary.namedMphilFemaleCount} Female.`,
    'scholars phd mphil male female guiding completed guided research'
  );

  // Build final structured export
  const dataset = {
    generatedAt: new Date().toISOString(),
    stats: {
      totalChunks: chunks.length,
      csChunks: chunks.filter(c => c.scope === 'cs').length,
      collegeChunks: chunks.filter(c => c.scope === 'college').length,
      facultyCount: facultyProfiles.length,
      maleFacultyCount: facultySummary.maleCount,
      femaleFacultyCount: facultySummary.femaleCount,
      placementRecords: csParsed.placements.length,
      departmentsCount: departmentsList.length,
      pdfsProcessed: pdfInventory.length,
      pdfsWithText: pdfInventory.filter(p => p.chars > 0).length,
      pdfsImageOnly: pdfInventory.filter(p => p.chars === 0).map(p => p.file),
    },
    facultySummary,
    scholarsSummary,
    csOverview: {
      established: 1983,
      bscStarted: 1983,
      mcaStarted: 1984,
      mphilPhdStarted: 2002,
      motto: 'Professional Excellence',
      hod: 'Dr. S. Britto Ramesh Kumar (Associate Professor & Head)',
      profileText: csParsed.profileText,
      visionMission: visionMissionText,
      bsc2025Pattern,
      mca2025Pattern,
      events: csParsed.csEvents,
      achievements: csParsed.achievements,
      alumni: csParsed.alumni,
      eContent: csParsed.eContent,
      placementsCount: csParsed.placements.length,
      placementsByYear: Object.fromEntries(
        Object.entries(placementsByYear).map(([yr, arr]) => [yr, arr.length])
      ),
      placements: csParsed.placements,
    },
    faculty: facultyProfiles,
    departments: departmentsList,
    chunks,
  };

  const outJs = `// Auto-generated by import-data.mjs — St. Joseph's College (Autonomous) CS Chatbot Knowledge Base\nwindow.SJC_CHATBOT_DATA = ${JSON.stringify(dataset)};\n`;
  await fs.writeFile(path.join(ROOT, 'data.js'), outJs, 'utf8');
  console.log('Generated data.js successfully!');
  console.log('Stats:', JSON.stringify(dataset.stats, null, 2));
  console.log('data.js size (MB):', (Buffer.byteLength(outJs, 'utf8') / (1024 * 1024)).toFixed(2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
