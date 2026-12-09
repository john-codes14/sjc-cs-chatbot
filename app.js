(function () {
  'use strict';

  const DATA = window.SJC_CHATBOT_DATA;
  const shell = document.getElementById('main-shell');
  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('search-input');
  const resultsStack = document.getElementById('results-stack');

  if (!DATA) {
    resultsStack.innerHTML = '<article class="response-card"><div class="response-body"><p>Knowledge base missing. Please ensure <code>data.js</code> is present.</p></div></article>';
    resultsStack.hidden = false;
    shell.classList.add('has-result');
    return;
  }

  // Stopwords (keep "college", "trichy", "tiruchirappalli" so college-level queries don't get confused with faculty)
  const STOPWORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'in', 'on', 'at', 'to', 'for', 'of', 'by', 'with', 'from', 'about',
    'and', 'or', 'as', 'that', 'this', 'what', 'which', 'who', 'whom',
    'where', 'when', 'why', 'how', 'can', 'could', 'should', 'would',
    'do', 'does', 'did', 'tell', 'me', 'give', 'show', 'list', 'please',
    'all', 'any', 'there', 'their', 'his', 'her', 'its', 'our', 'your',
    'st', 'joseph', 'josephs', 'autonomous'
  ]);

  const SYNONYMS = {
    hod: ['head', 'britto'],
    head: ['hod', 'britto'],
    prof: ['faculty', 'professor', 'assistant'],
    professor: ['faculty', 'assistant', 'associate'],
    staff: ['faculty', 'members'],
    teachers: ['faculty', 'assistant'],
    syllabus: ['curriculum', 'courses', 'subject', 'subjects', 'unit'],
    curriculum: ['syllabus', 'courses', 'pattern'],
    subjects: ['courses', 'syllabus', 'pattern'],
    subject: ['course', 'syllabus'],
    marks: ['cia', 'evaluation', 'passing', 'grading'],
    exam: ['examination', 'cia', 'semester'],
    exams: ['examination', 'cia', 'semester'],
    rules: ['regulations', 'disciplinary', 'attendance'],
    timing: ['timings', 'hours'],
    time: ['timings', 'hours'],
    library: ['arrupe'],
    arrupe: ['library'],
    cia: ['internal', 'assessment', 'marks', 'passing'],
    passing: ['minimum', 'marks', 'cia'],
    principal: ['arockiasamy', 'arockiam'],
    placed: ['placement', 'placements', 'recruiters'],
    job: ['placement', 'placements', 'recruiters'],
    jobs: ['placement', 'placements', 'recruiters'],
    ai: ['artificial', 'intelligence'],
    ml: ['machine', 'learning'],
    iot: ['internet', 'things'],
    phd: ['ph.d', 'doctoral', 'doctor'],
    publications: ['papers', 'articles', 'journal', 'scopus'],
    papers: ['publications', 'articles', 'journal'],
    award: ['awards', 'honour', 'honours', 'prize'],
    awards: ['award', 'honour', 'honours', 'prize'],
    project: ['projects', 'funded', 'grant'],
    projects: ['project', 'funded', 'grant'],
    guide: ['guides', 'guiding', 'supervisor'],
    guides: ['guide', 'guiding', 'supervisor'],
    contact: ['phone', 'mobile', 'email', 'address', 'website']
  };

  function tokenize(str) {
    return (str || '')
      .toLowerCase()
      .replace(/[^a-z0-9.+_-]+/g, ' ')
      .split(/\s+/)
      .filter(t => t.length > 1 && !STOPWORDS.has(t));
  }

  function expandQueryTokens(tokens) {
    const out = new Set(tokens);
    for (const t of tokens) {
      const clean = t.replace(/\./g, '');
      if (SYNONYMS[clean]) {
        SYNONYMS[clean].forEach(s => out.add(s));
      }
      if (clean !== t) out.add(clean);
    }
    return [...out];
  }

  // Build BM25 Inverted Index once on load
  const DOCS = DATA.chunks.map(c => {
    const full = `${c.title} ${c.category} ${c.keywords || ''} ${c.text}`;
    const tokens = tokenize(full);
    const tf = new Map();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    return { chunk: c, len: tokens.length || 1, tf, lowerFull: full.toLowerCase() };
  });

  const AVG_LEN = DOCS.reduce((acc, d) => acc + d.len, 0) / (DOCS.length || 1);
  const DF = new Map();
  for (const d of DOCS) {
    for (const t of d.tf.keys()) DF.set(t, (DF.get(t) || 0) + 1);
  }

  // Faculty name matching helper
  const GENERIC_FAC_WORDS = new Set(['joseph', 'josephs', 'college', 'mary', 'john', 'kumar', 'science', 'computer', 'arockiam']);
  function findMatchingFaculty(query) {
    const q = query.toLowerCase().replace(/\b(dr|rev|mr|ms|prof|sj|cs)\b\.?/g, ' ').replace(/[^a-z\s]/g, ' ').trim();
    const words = q.split(/\s+/).filter(w => w.length >= 3 && !STOPWORDS.has(w) && !GENERIC_FAC_WORDS.has(w));
    const matches = [];
    for (const f of DATA.faculty) {
      const nameLow = f.name.toLowerCase();
      const nameParts = nameLow
        .replace(/\b(dr|rev|sj)\b\.?/g, '')
        .split(/[^a-z]+/)
        .filter(p => p.length >= 3 && !GENERIC_FAC_WORDS.has(p));
      let score = 0;
      for (const w of words) {
        if (nameParts.includes(w)) score += w.length >= 5 ? 4 : 3;
      }
      if (score >= 4) matches.push({ faculty: f, score });
    }
    matches.sort((a, b) => b.score - a.score);
    return matches;
  }

  function searchChunks(query, limit = 6) {
    const baseTokens = tokenize(query);
    const tokens = expandQueryTokens(baseTokens);
    const qLower = query.toLowerCase().trim();
    const courseCodeMatch = qLower.match(/\b\d{2}[a-z]{3,4}\d[a-z0-9]{2,6}\b/i);

    const hasFacultyName = findMatchingFaculty(query).length > 0;
    const facultyTerms = /\b(faculty|professor|prof|staff|teacher|teachers|hod|head|guide|guides)\b/i.test(query);
    const collegeIntent = !hasFacultyName && !facultyTerms &&
      /\b(college|principal|controller|coe|naac|nirf|arrupe|library|attendance|medical leave|cia|passing|grading|dress|ragging|malpractice|calendar|notices|announcements|sjcrg|research grant|established|heritage|statutes|ordinances|hostel|parking|timing|timings)\b/i.test(query);
    const csIntent = /\b(cs|computer science|bca|bsc|b\.sc|mca|faculty|hod|britto|vimal|aloysius|santiago|placement|syllabus|25ucs|25pca)\b/i.test(query);

    const scored = [];
    for (const d of DOCS) {
      let score = 0;
      for (const t of tokens) {
        const freq = d.tf.get(t) || 0;
        if (!freq) continue;
        const df = DF.get(t) || 1;
        const idf = Math.log(1 + (DOCS.length - df + 0.5) / (df + 0.5));
        const k1 = 1.4;
        const b = 0.65;
        const tfNorm = (freq * (k1 + 1)) / (freq + k1 * (1 - b + b * (d.len / AVG_LEN)));
        const isOriginal = baseTokens.includes(t);
        score += idf * tfNorm * (isOriginal ? 1.4 : 0.7);
      }

      if (score === 0) continue;

      if (qLower.length > 4 && d.lowerFull.includes(qLower)) score += 6;
      if (courseCodeMatch && d.lowerFull.includes(courseCodeMatch[0])) score += 24;

      const titleLow = d.chunk.title.toLowerCase();
      for (const bt of baseTokens) {
        if (titleLow.includes(bt)) score += 1.6;
      }

      if (collegeIntent) {
        if (d.chunk.scope === 'college') score *= 1.85;
        if (d.chunk.category === 'CS Faculty Profile') score *= 0.4;
      } else if (csIntent && d.chunk.scope === 'cs') {
        score *= 1.25;
      }

      if (d.chunk.category === 'CS Syllabus 2025') score *= 1.25;
      if (d.chunk.source === 'Statutes-Ordinances-pertaining_to_Academics_pdf.pdf' || d.chunk.source === 'College Data') {
        score *= 1.35;
      }

      scored.push({ chunk: d.chunk, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit);
  }

  // Extract the most relevant contiguous block of lines from a chunk, bounded to maxChars
  function extractRelevantSnippet(text, query, maxChars = 460) {
    const cleanText = text.replace(/^Faculty:[\s\S]*?Phone:[^\n]*\n+/i, '').trim();
    const lines = cleanText.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    if (cleanText.length <= maxChars) return cleanText;

    const baseTokens = tokenize(query);
    const expanded = expandQueryTokens(baseTokens);

    const chunkFreq = {};
    for (const t of baseTokens) {
      let count = 0;
      for (const line of lines) if (line.toLowerCase().includes(t)) count++;
      chunkFreq[t] = count || 1;
    }

    const lineScores = lines.map(line => {
      const low = line.toLowerCase();
      let s = 0;
      const matched = new Set();
      for (const t of baseTokens) {
        if (low.includes(t)) {
          s += 5 / Math.sqrt(chunkFreq[t]);
          matched.add(t);
        }
      }
      for (const t of expanded) {
        if (!baseTokens.includes(t) && low.includes(t)) {
          s += 0.8;
        }
      }
      if (baseTokens.length > 0 && line.length < 50) {
        const headingLow = line.toLowerCase();
        if (baseTokens.some(t => headingLow === t) || baseTokens.filter(t => headingLow.includes(t)).length >= 2) {
          s += 6;
        }
      }
      return { s, matched };
    });

    // Score each window by distinct base query tokens weighted by inverse frequency and proximity to window start
    let bestIdx = 0;
    let bestWindowScore = -1;
    for (let i = 0; i < lines.length; i++) {
      const winMatched = new Set();
      let chars = 0;
      let spanLines = 0;
      let proximityScore = 0;
      for (let j = i; j < lines.length && chars < maxChars; j++) {
        for (const m of lineScores[j].matched) winMatched.add(m);
        proximityScore += lineScores[j].s / (1 + (j - i) * 0.6);
        chars += lines[j].length + 1;
        spanLines++;
      }
      let distinctScore = 0;
      for (const m of winMatched) {
        distinctScore += 10 / Math.sqrt(chunkFreq[m]);
      }
      const combined = distinctScore + proximityScore - spanLines * 0.05;
      if (combined > bestWindowScore) {
        bestWindowScore = combined;
        bestIdx = i;
      }
    }

    if (bestIdx > 0 && lineScores[bestIdx].s === 0 && lineScores[bestIdx - 1].s > 0 && lines[bestIdx - 1].length < 70) {
      bestIdx -= 1;
    }

    const picked = [];
    let total = 0;
    for (let i = bestIdx; i < lines.length; i++) {
      const line = lines[i];
      if (total + line.length + 1 > maxChars) {
        if (!picked.length) picked.push(line.slice(0, maxChars - 1) + '…');
        break;
      }
      picked.push(line);
      total += line.length + 1;
    }

    return picked.join('\n');
  }

  // Parse semester courses cleanly from 2025 B.Sc CS or MCA programme pattern text
  function extractSemesterCourses(patternText, semNum) {
    const startIdx = patternText.indexOf('Course Details');
    const body = startIdx >= 0 ? patternText.slice(startIdx) : patternText;
    const lines = body.split('\n').map(l => l.trim()).filter(Boolean);

    let inTargetSem = false;
    const semLines = [];
    for (const line of lines) {
      if (/^[1-6]$/.test(line)) {
        const n = Number(line);
        if (n === semNum) {
          inTargetSem = true;
          continue;
        } else if (inTargetSem) {
          break;
        }
      }
      if (inTargetSem) {
        if (/^(Total|Extra Credit Course)\b/i.test(line)) break;
        semLines.push(line);
      }
    }

    // Parse lines into course entries starting with course code (e.g. 25UCS13CC01 or 25PCA1CC01)
    const courses = [];
    let current = null;
    for (const l of semLines) {
      const codeMatch = l.match(/^(25[A-Z]{2,3}\d[A-Z0-9]{4,7})\b\s*(.*)$/);
      if (codeMatch) {
        if (current) courses.push(current);
        current = { code: codeMatch[1], rest: codeMatch[2] ? [codeMatch[2]] : [] };
      } else if (current && !/^(I|II|III|IV|GL|GE|CC|AC|AO|AECC|AEC|VE|SEC|SL|DSE|OE|RM|IS|PW|CE|Major|Minor)$/i.test(l)) {
        current.rest.push(l);
      }
    }
    if (current) courses.push(current);

    return courses.map(c => {
      // Strip trailing exam scheme numbers (e.g. "5 4 100 100 100" or "0 2 - 100 100")
      const joined = c.rest
        .join(' ')
        .replace(/\s+\d+\s+\d+\s+(\d+|-)\s+(\d+|-)\s+(\d+|-)\s*$/, '')
        .replace(/\s+\d+\s+-\s+\d+\s*$/, '')
        .trim();
      return `- \`${c.code}\` — ${joined}`;
    }).filter(Boolean);
  }

  // Format concise summary for a specific course code (e.g., 25UCS13CC01)
  function answerCourseCode(code, query) {
    const upperCode = code.toUpperCase();
    const hits = searchChunks(upperCode, 5).filter(h =>
      h.chunk.text.toUpperCase().includes(upperCode) && !h.chunk.title.includes('Page 13') && !h.chunk.title.includes('Page 12')
    );
    const hit = hits[0] || searchChunks(upperCode, 3)[0];
    if (!hit) return null;

    const wantUnits = /\b(unit|units|topics|syllabus|content)\b/i.test(query);
    const text = hit.chunk.text;
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

    const codeIdx = lines.findIndex(l => l.toUpperCase().includes(upperCode));
    const slice = codeIdx >= 0 ? lines.slice(codeIdx, codeIdx + 18) : lines.slice(0, 16);

    const filtered = [];
    let chars = 0;
    for (const l of slice) {
      if (!wantUnits && /^UNIT\s+II\b/i.test(l)) break;
      if (chars + l.length > 480) break;
      filtered.push(l);
      chars += l.length + 1;
    }

    return {
      answer: `### ${upperCode}\n${filtered.join('\n')}`,
      sources: [hit.chunk.source]
    };
  }

  function generateAnswer(query) {
    const q = query.trim();

    // 1. Greeting / Help
    if (/^(hi|hello|hey|good\s+(morning|afternoon|evening)|help|what can you do)\b/i.test(q)) {
      return {
        answer:
          `Ask anything about the **CS Department** or **St. Joseph's College**: CS faculty profiles, 2025 B.Sc. CS & MCA subjects, placements, library timings, attendance/CIA rules, or college contact info.`,
        sources: []
      };
    }

    // 2. Specific Course Code Lookup (e.g. 25UCS13CC01, 25PCA1CC01)
    const codeMatch = q.match(/\b(2[0-5][A-Z]{2,4}\d[A-Z0-9]{3,7})\b/i);
    if (codeMatch) {
      const courseRes = answerCourseCode(codeMatch[1], q);
      if (courseRes) return courseRes;
    }

    // 3. Specific Faculty Lookup (check before general college queries)
    const facMatches = findMatchingFaculty(q);
    if (facMatches.length > 0 && facMatches[0].score >= 4) {
      const f = facMatches[0].faculty;
      const askContact = /\b(email|mail|phone|mobile|contact|number|reach)\b/i.test(q);
      const askQual = /\b(qualif|degree|education|studied|phd|net|set)\b/i.test(q);
      const askScholars = /\b(scholars?|guided|guiding|supervis\w*|students?)\b/i.test(q);
      const askSpecific = /\b(awards?|projects?|publications?|papers?|journals?|books?|patents?|research|specializ\w*|areas?|interests?|experience|resource|scopus|guides?)\b/i.test(q);

      if (askScholars && (f.phdCompleted || f.phdGuiding || f.mphilGuided || f.isPhdGuide || f.isMphilAdvisor)) {
        const lines = [];
        if (f.phdCompleted || f.phdGuiding || f.isPhdGuide) {
          lines.push(`- **Ph.D. Scholars:** ${f.phdCompleted || 0} completed, ${f.phdGuiding || 0} currently guiding`);
        }
        if (f.mphilGuided || f.isMphilAdvisor) {
          lines.push(`- **M.Phil. Scholars:** ${f.mphilGuided ? `${f.mphilGuided}+ guided` : 'Recognized M.Phil. research advisor'}`);
        }
        if (f.phdScholars && f.phdScholars.length) {
          const m = f.phdScholars.filter(s => s.gender === 'Male').length;
          const fem = f.phdScholars.filter(s => s.gender === 'Female').length;
          lines.push(`- **Named Ph.D. Graduates (${f.phdScholars.length}):** ${m} Male, ${fem} Female${f.phdScholars.length - m - fem ? `, ${f.phdScholars.length - m - fem} unspecified` : ''}`);
        }
        if (f.mphilScholars && f.mphilScholars.length) {
          const m = f.mphilScholars.filter(s => s.gender === 'Male').length;
          const fem = f.mphilScholars.filter(s => s.gender === 'Female').length;
          lines.push(`- **Named M.Phil. Graduates (${f.mphilScholars.length}):** ${m} Male, ${fem} Female`);
        }
        return {
          answer: `### ${f.name} — Research Scholars\n${lines.join('\n')}`,
          sources: [f.file]
        };
      }

      if (askContact && !askQual && !askSpecific) {
        return {
          answer:
            `### ${f.name}\n` +
            `- **Role:** ${f.designation}\n` +
            `- **Email:** ${f.emails.join(', ')}\n` +
            `- **Phone:** ${f.phones.join(', ')}`,
          sources: [f.file]
        };
      }

      if (askQual && !askContact && !askSpecific) {
        return {
          answer:
            `### ${f.name}\n` +
            `- **Role:** ${f.designation}\n` +
            `- **Qualifications:** ${f.qualifications}`,
          sources: [f.file]
        };
      }

      if (askSpecific) {
        const facNameTokens = new Set(tokenize(f.name));
        const topicTokens = expandQueryTokens(tokenize(q)).filter(t => !facNameTokens.has(t));
        const facDocs = DOCS
          .filter(d => d.chunk.source === f.file)
          .map(d => {
            const bodyOnly = d.chunk.text.replace(/^Faculty:[\s\S]*?Phone:[^\n]*\n+/i, '').toLowerCase();
            let s = 0;
            for (const t of topicTokens) {
              if (bodyOnly.includes(t)) s += 3;
            }
            return { chunk: d.chunk, score: s };
          })
          .sort((a, b) => b.score - a.score);

        const topDoc = facDocs[0];
        const snippet = topDoc && topDoc.score > 0
          ? extractRelevantSnippet(topDoc.chunk.text, topicTokens.join(' '), 380)
          : '';
        return {
          answer:
            `### ${f.name}\n` +
            `**${f.designation}** · ${f.qualifications}\n\n` +
            (snippet || f.highlights.slice(0, 4).map(h => `- ${h}`).join('\n')),
          sources: [f.file]
        };
      }

      // General concise profile card
      return {
        answer:
          `### ${f.name}\n` +
          `- **Role:** ${f.designation} (${f.gender})\n` +
          `- **Qualifications:** ${f.qualifications}\n` +
          (f.specialization ? `- **Specialization:** ${f.specialization}\n` : '') +
          `- **Email:** ${f.emails[0]} · **Phone:** ${f.phones[0]}` +
          (f.experienceYears ? ` · **Experience:** ${f.experienceYears} yrs` : ''),
        sources: [f.file]
      };
    }

    // 4. HOD Query
    if (/\b(hod|head of (the )?department|head of cs|head of computer science)\b/i.test(q) && !/\bother\b/i.test(q)) {
      const hod = DATA.faculty.find(f => f.isHod);
      if (hod) {
        const askContact = /\b(email|mail|phone|mobile|contact|number)\b/i.test(q);
        if (askContact) {
          return {
            answer:
              `### ${hod.name} (HOD, CS)\n` +
              `- **Email:** ${hod.emails.join(', ')}\n` +
              `- **Phone:** ${hod.phones.join(', ')}`,
            sources: [hod.file]
          };
        }
        return {
          answer:
            `### ${hod.name}\n` +
            `- **Role:** ${hod.designation}\n` +
            `- **Qualifications:** ${hod.qualifications}\n` +
            `- **Email:** ${hod.emails[0]} · **Phone:** ${hod.phones[0]}`,
          sources: [hod.file]
        };
      }
    }

    // 5. College Overview / Principal / Controller / Contact / NIRF / NAAC
    if (
      /\b(principal|controller of exam(?:ination)?s?|coe|naac|nirf|heritage status)\b/i.test(q) ||
      (/\bcollege\b/i.test(q) && /\b(phone|email|contact|address|website|rank|established|started|history|overview|motto)\b/i.test(q))
    ) {
      const profileChunk = DATA.chunks.find(c => c.category === 'College Profile');
      if (profileChunk) {
        if (/\b(phone|email|contact|address|website)\b/i.test(q)) {
          return {
            answer:
              `### St. Joseph's College (Autonomous) — Contact\n` +
              `- **Address:** Tiruchirappalli - 620002, Tamil Nadu, India\n` +
              `- **Phone:** 0431-2700320 / 4226436\n` +
              `- **Email:** college@mail.sjctni.edu\n` +
              `- **Website:** www.sjctni.edu`,
            sources: ['College Profile']
          };
        }
        if (/\b(controller of exam(?:ination)?s?|coe)\b/i.test(q)) {
          return {
            answer:
              `### Controller of Examinations — St. Joseph's College (Autonomous)\n` +
              `**Dr. K. Alex** (Principal: Rev. Dr. M. Arockiasamy Xavier SJ)`,
            sources: ['College Profile']
          };
        }
        if (/\bprincipal\b/i.test(q) && !/\b(history|rank|naac|nirf)\b/i.test(q)) {
          return {
            answer:
              `### Principal — St. Joseph's College (Autonomous)\n` +
              `**Rev. Dr. M. Arockiasamy Xavier SJ** (Controller of Examinations: Dr. K. Alex)`,
            sources: ['College Profile']
          };
        }
        const snippet = extractRelevantSnippet(profileChunk.text, q, 480);
        return {
          answer: `### St. Joseph's College (Autonomous)\n${snippet}`,
          sources: ['College Profile']
        };
      }
    }

    // 6. Research Scholars (Ph.D. & M.Phil. counts, guides, male/female breakdown)
    if (/\b(scholars?|guiding|guided)\b/i.test(q) && !/\bgoogle scholar\b/i.test(q) && DATA.scholarsSummary) {
      const ss = DATA.scholarsSummary;
      const askGender = /\b(male|female|men|women|boys|girls|gender)\b/i.test(q);
      const askMphil = /\bm\.?\s*phil\b/i.test(q) && !/\bph\.?\s*d\b/i.test(q);
      const askPhd = /\bph\.?\s*d\b/i.test(q) && !/\bm\.?\s*phil\b/i.test(q);

      if (askGender) {
        return {
          answer:
            `### CS Research Scholars — Male & Female Breakdown\n` +
            `- **Ph.D. Scholars (from CVs):** **${ss.cvPhdCompletedTotal}** completed (13 Dr. Britto, 8 Dr. Aloysius) & **${ss.cvPhdGuidingTotal}** currently guiding (4 Dr. Britto, 4 Dr. Aloysius, 4 Dr. Sheela, 2 Dr. Jude Nirmal).\n` +
            `- **Named Ph.D. Scholars (${ss.namedPhdScholarsCount} under Dr. Britto):** **${ss.namedPhdMaleCount} Male**, **${ss.namedPhdFemaleCount} Female**, ${ss.namedPhdUnspecifiedCount} unspecified (\`Dr. I. Carol\`). *(Ongoing/Aloysius scholars aren't named in PDFs.)*\n` +
            `- **Named M.Phil. Scholars (${ss.namedMphilScholarsCount} under Dr. Maheswaran):** **${ss.namedMphilMaleCount} Male**, **${ss.namedMphilFemaleCount} Female** (out of ${ss.cvMphilGuidedMinTotal}+ M.Phil. guided across CVs).`,
          sources: ['F12CS15.pdf', 'T10CS23.pdf', 'T01CS26.pdf', 'F24CS02.pdf', 'T05CS09.pdf']
        };
      }

      if (askMphil) {
        return {
          answer:
            `### CS M.Phil. Scholars\n` +
            `- **Total Guided (CVs):** **${ss.cvMphilGuidedMinTotal}+** (20+ Dr. Aloysius, 17 Dr. Britto, 13 Dr. K. Maheswaran, 8 M. Venkatesh Saravanakumar).\n` +
            `- **Named Scholars (${ss.namedMphilScholarsCount} under Dr. Maheswaran):** **${ss.namedMphilMaleCount} Male**, **${ss.namedMphilFemaleCount} Female**.`,
          sources: ['T01CS26.pdf', 'F12CS15.pdf', 'T10CS23.pdf', 'F18CC01.pdf']
        };
      }

      if (askPhd) {
        return {
          answer:
            `### CS Ph.D. Research Scholars\n` +
            `- **Department Profile:** **${ss.deptProfilePhdsProduced} Ph.Ds produced**, **${ss.deptProfilePhdGuides} Ph.D. research guides**.\n` +
            `- **Uploaded CVs:** **${ss.cvPhdCompletedTotal} completed** (13 Dr. Britto, 8 Dr. Aloysius) & **${ss.cvPhdGuidingTotal} guiding** (4 Dr. Britto, 4 Dr. Aloysius, 4 Dr. Sheela, 2 Dr. Jude Nirmal).`,
          sources: ['F12CS15.pdf', 'T01CS26.pdf', 'F24CS02.pdf', 'T05CS09.pdf']
        };
      }

      return {
        answer:
          `### CS Department Research Scholars\n` +
          `- **Ph.D.:** **${ss.cvPhdCompletedTotal} completed**, **${ss.cvPhdGuidingTotal} currently guiding** (Dept. profile notes ${ss.deptProfilePhdsProduced} Ph.Ds produced, ${ss.deptProfilePhdGuides} guides).\n` +
          `- **M.Phil.:** **${ss.cvMphilGuidedMinTotal}+ guided** across faculty CVs.\n` +
          `- **Named Gender Breakdown:** Ph.D. (${ss.namedPhdScholarsCount} named): ${ss.namedPhdMaleCount} Male, ${ss.namedPhdFemaleCount} Female, ${ss.namedPhdUnspecifiedCount} unspecified; M.Phil. (${ss.namedMphilScholarsCount} named): ${ss.namedMphilMaleCount} Male, ${ss.namedMphilFemaleCount} Female.`,
        sources: ['F12CS15.pdf', 'T01CS26.pdf', 'T10CS23.pdf', 'F24CS02.pdf']
      };
    }

    // 7. Faculty Filters (Gender, Aided/Unaided, PhD/NET/SET/Guides, Research Specialization, All/Count)
    if (/\b(male|female|men|women|gender)\b/i.test(q) && /\b(faculty|staff|professors?|teachers?|cs|dept|department)\b/i.test(q) && DATA.facultySummary) {
      const fs = DATA.facultySummary;
      const onlyFemale = /\b(female|women)\b/i.test(q) && !/\b(male|men)\b/i.test(q);
      const onlyMale = /\b(male|men)\b/i.test(q) && !/\b(female|women)\b/i.test(q);
      const wantList = /\b(list|who|names|all)\b/i.test(q);

      if (onlyFemale) {
        return {
          answer:
            `### Female CS Faculty (${fs.femaleCount} of ${fs.indexedProfilesCount} Profiles)\n` +
            fs.femaleNames.map((n, i) => `${i + 1}. **${n}**`).join('\n'),
          sources: ['22 Faculty Profile PDFs']
        };
      }
      if (onlyMale) {
        return {
          answer:
            `### Male CS Faculty (${fs.maleCount} of ${fs.indexedProfilesCount} Profiles)\n` +
            fs.maleNames.map((n, i) => `${i + 1}. **${n}**`).join('\n'),
          sources: ['22 Faculty Profile PDFs']
        };
      }

      let body =
        `### CS Department Faculty Strength & Gender\n` +
        `- **Uploaded Faculty Profiles:** **${fs.indexedProfilesCount}** (**${fs.maleCount} Male**, **${fs.femaleCount} Female**)\n` +
        `- **Department Profile Page:** **${fs.deptProfileTotal} total staff** (**${fs.deptProfileAided} Aided**, **${fs.deptProfileUnaided} Unaided**) — 17 Ph.D. holders, 7 Ph.D. guides, 4 NET, 6 SET.`;
      if (wantList) {
        body += `\n- **Male (${fs.maleCount}):** ${fs.maleNames.join(', ')}\n- **Female (${fs.femaleCount}):** ${fs.femaleNames.join(', ')}`;
      }
      return { answer: body, sources: ['22 Faculty Profile PDFs', 'CS Department Profile'] };
    }

    if (/\b(phd|ph\.d|doctorate|net|set|research guide|guides|mphil advisor)\b/i.test(q) && /\b(faculty|who|which|list|cs|staff|professors?|how many)\b/i.test(q)) {
      const wantNet = /\bnet\b/i.test(q);
      const wantSet = /\bset\b/i.test(q);
      const wantGuide = /\b(guide|guides|advisor)\b/i.test(q);
      const wantMphil = /\bm\.?\s*phil\b/i.test(q);
      const filtered = DATA.faculty.filter(f => {
        if (wantNet && wantSet) return f.hasNet || f.hasSet;
        if (wantNet) return f.hasNet;
        if (wantSet) return f.hasSet;
        if (wantMphil && wantGuide) return f.isMphilAdvisor;
        if (wantGuide) return f.isPhdGuide;
        return f.hasPhd;
      });
      const label = wantNet ? 'NET Qualified' : wantSet ? 'SET Qualified' : (wantMphil && wantGuide) ? 'M.Phil. Research Advisors' : wantGuide ? 'Ph.D. Research Guides' : 'Ph.D. Holders';
      return {
        answer:
          `### CS Faculty — ${label} (${filtered.length} in uploaded CVs)\n` +
          filtered.map(f => `- **${f.name}** — ${f.qualifications}`).join('\n'),
        sources: filtered.slice(0, 4).map(f => f.file)
      };
    }

    if (/\b(faculty|professor|professors|staff|who)\b.*\b(specializ|research|work|interest|iot|big data|cloud|machine learning|ai|blockchain|data mining|recommender|analytics)\b/i.test(q)) {
      const hits = searchChunks(q, 15).filter(h => h.chunk.category === 'CS Faculty Profile');
      const seenFac = new Set();
      const lines = [];
      for (const h of hits) {
        const fac = DATA.faculty.find(f => f.file === h.chunk.source);
        if (!fac || seenFac.has(fac.id)) continue;
        seenFac.add(fac.id);
        const snip = extractRelevantSnippet(h.chunk.text, q, 140).replace(/\n+/g, ' ');
        lines.push(`- **${fac.name}** (${fac.qualifications}): ${snip}`);
        if (lines.length >= 5) break;
      }
      if (lines.length) {
        return {
          answer: `### Matching CS Faculty\n${lines.join('\n')}`,
          sources: [...seenFac].slice(0, 5).map(id => `${id}.pdf`)
        };
      }
    }

    if (/\b(all|list|how many|count|total|aided|unaided)\b.*\b(faculty|staff|professors|teachers)\b/i.test(q) || /\b(cs faculty|faculty list|faculty members)\b/i.test(q)) {
      const fs = DATA.facultySummary;
      const onlyCount = /\b(how many|count|total|strength|aided|unaided)\b/i.test(q) && !/\b(list|all|names|who)\b/i.test(q);
      if (onlyCount && fs) {
        return {
          answer:
            `### CS Department Faculty Strength\n` +
            `- **Department Profile:** **${fs.deptProfileTotal} total staff** (**${fs.deptProfileAided} Aided**, **${fs.deptProfileUnaided} Unaided**; 17 Ph.D., 7 Ph.D. guides, 4 NET, 6 SET).\n` +
            `- **Uploaded Faculty CVs:** **${fs.indexedProfilesCount} profiles** (**${fs.maleCount} Male**, **${fs.femaleCount} Female**; ${fs.phdHoldersCount} Ph.D. holders, ${fs.netCount} NET, ${fs.setCount} SET).`,
          sources: ['CS Department Profile', '22 Faculty Profile PDFs']
        };
      }
      return {
        answer:
          `### CS Department Faculty (${DATA.faculty.length} Profiles: ${fs ? `${fs.maleCount}M / ${fs.femaleCount}F` : ''})\n` +
          DATA.faculty.map((f, i) => `${i + 1}. **${f.name}** — ${f.designation}`).join('\n'),
        sources: ['22 Faculty Profile PDFs']
      };
    }

    // 7b. College Departments Count / List
    if (/\b(departments?)\b/i.test(q) && /\b(how many|total|count|list|all|college|sjc|joseph)\b/i.test(q) && !/\bcomputer science\b/i.test(q)) {
      const wantList = /\b(list|all|names|what are)\b/i.test(q);
      return {
        answer:
          `### Academic Departments (${DATA.departments.length})\n` +
          (wantList
            ? DATA.departments.map(d => d.name).join(', ')
            : `St. Joseph's College (Autonomous) has **${DATA.departments.length} academic departments** (including Computer Science, AI, IT, Data Science, Mathematics, Physics, Chemistry, Commerce, English, etc.).`),
        sources: ['02_Departments.md']
      };
    }

    // 7. Motto, Vision, Mission, PEO, PO, PSO
    if (/\bmotto\b/i.test(q)) {
      return {
        answer:
          `- **CS Department Motto:** "${DATA.csOverview.motto}"\n` +
          `- **College Motto:** "Pro Bono et Vero" (for the Good and the True)`,
        sources: ['CS Department Profile', 'College Profile']
      };
    }

    if (/\b(vision|mission|peo|pso|programme specific|programme educational|programme outcomes)\b/i.test(q)) {
      const vm = DATA.csOverview.visionMission;
      const wantVision = /\bvision\b/i.test(q);
      const wantMission = /\bmission\b/i.test(q);
      const wantPeo = /\b(peo|programme educational)\b/i.test(q);
      const wantPo = /\b(po|pos|programme outcomes)\b/i.test(q);
      const wantPso = /\b(pso|psos|programme specific)\b/i.test(q);

      const getBlock = (startRe, endRe) => {
        const m = vm.match(new RegExp(`${startRe}([\\s\\S]*?)(?=${endRe}|$)`, 'i'));
        return m ? m[0].trim() : '';
      };

      const parts = [];
      if (wantVision) parts.push(getBlock('Vision', 'Mission'));
      if (wantMission) parts.push(getBlock('Mission', 'B\\.Sc\\. COMPUTER SCIENCE - xi|Programme Educational'));
      if (wantPeo) parts.push(getBlock('Programme Educational Objectives', 'Programme Outcomes'));
      if (wantPo) parts.push(getBlock('Programme Outcomes', 'Programme Specific'));
      if (wantPso) parts.push(getBlock('Programme Specific Objectives', '$'));

      const out = parts.filter(Boolean).join('\n\n') || getBlock('Vision', 'B\\.Sc\\. COMPUTER SCIENCE - xi');
      return {
        answer: `### B.Sc. Computer Science — Vision & Outcomes\n${out}`,
        sources: ['2025_B_SC__COMPUTER_SCIENCE.pdf']
      };
    }

    // 8. CS Placements & Recruiters
    if (/\b(placement|placements|placed|recruiter|recruiters|company|companies|salary|package)\b/i.test(q)) {
      const yearMatch = q.match(/\b(2024|2022|2021|2019-20|2019|2018-19)\b/);
      const nonCompanyWords = new Set([
        'cs', 'bsc', 'b.sc', 'msc', 'm.sc', 'mca', 'bca', 'computer', 'science', 'department', 'dept',
        'placement', 'placements', 'placed', 'recruiter', 'recruiters', 'company', 'companies',
        'students', 'student', 'many', 'how', 'total', 'count', 'number', 'got', 'were', 'from',
        'list', 'summarize', 'summary', 'top', 'year', 'details', 'record', 'records'
      ]);
      const compWords = tokenize(q).filter(w => !nonCompanyWords.has(w) && !/^\d{4}$/.test(w));

      let list = DATA.csOverview.placements;
      if (yearMatch) {
        list = list.filter(p => p.year.includes(yearMatch[1]));
      }
      if (compWords.length) {
        const compFiltered = list.filter(p =>
          compWords.some(cw => p.company.toLowerCase().includes(cw) || p.student.toLowerCase().includes(cw))
        );
        if (compFiltered.length) list = compFiltered;
      }

      const byCompany = {};
      for (const p of list) {
        byCompany[p.company] = byCompany[p.company] || [];
        byCompany[p.company].push(`${p.student} (${p.programme})`);
      }
      const sortedComps = Object.entries(byCompany).sort((a, b) => b[1].length - a[1].length);

      let body = `### CS Placements — ${list.length} records${yearMatch ? ` (${yearMatch[1]})` : ''}\n`;
      if (!yearMatch && !compWords.length) {
        const yrSummary = Object.entries(DATA.csOverview.placementsByYear)
          .map(([y, c]) => `${y}: **${c}**`)
          .join(' · ');
        body += `By year: ${yrSummary}\n\n`;
      }

      if (compWords.length) {
        body += sortedComps.slice(0, 6).map(([comp, studs]) =>
          `- **${comp}** (${studs.length}): ${studs.slice(0, 8).join(', ')}${studs.length > 8 ? ` (+${studs.length - 8} more)` : ''}`
        ).join('\n');
      } else {
        body += `**Top Recruiters:** ` + sortedComps.slice(0, 8).map(([comp, studs]) => `${comp} (${studs.length})`).join(', ');
      }

      return { answer: body, sources: ['CS Department Placements'] };
    }

    // 9. Distinguished Alumni
    if (/\b(alumni|alumnus|alumnae)\b/i.test(q) && /\b(cs|computer science|department)\b/i.test(q)) {
      return {
        answer:
          `### Distinguished Alumni — CS Department\n` +
          DATA.csOverview.alumni.slice(0, 10).map(a => `- **${a.name}** — ${a.role}`).join('\n'),
        sources: ['CS Department Profile']
      };
    }

    // 10. 2025 B.Sc CS / MCA Programme Pattern / Semester Subjects
    if (/\b(curriculum|course structure|programme structure|programme pattern|subjects|subject|syllabus|courses)\b/i.test(q) && /\b(bsc|b\.sc|mca|2025|sem|semester)\b/i.test(q)) {
      const semMatch = q.match(/\b(?:sem(?:ester)?\s*[-:]?\s*|(\d)(?:st|nd|rd|th)\s+sem(?:ester)?)\s*([1-6])?\b/i);
      const semNum = semMatch ? Number(semMatch[1] || semMatch[2]) : null;
      const wantMca = /\bmca\b/i.test(q);
      const wantBsc = /\b(bsc|b\.sc|ug)\b/i.test(q) || !wantMca;

      if (semNum) {
        const pattern = wantMca ? DATA.csOverview.mca2025Pattern : DATA.csOverview.bsc2025Pattern;
        const label = wantMca ? 'MCA (2025)' : 'B.Sc. Computer Science (2025)';
        const src = wantMca ? '2025_MCA.pdf' : '2025_B_SC__COMPUTER_SCIENCE.pdf';
        const courses = extractSemesterCourses(pattern, semNum);
        if (courses.length) {
          return {
            answer: `### ${label} — Semester ${semNum} Subjects\n${courses.join('\n')}`,
            sources: [src]
          };
        }
      }

      // Concise multi-semester overview if no specific semester was given
      const pattern = wantMca ? DATA.csOverview.mca2025Pattern : DATA.csOverview.bsc2025Pattern;
      const label = wantMca ? 'MCA (2025 LOCF)' : 'B.Sc. Computer Science (2025 LOCF)';
      const src = wantMca ? '2025_MCA.pdf' : '2025_B_SC__COMPUTER_SCIENCE.pdf';
      const maxSem = wantMca ? 4 : 6;
      const semSummaries = [];
      for (let s = 1; s <= maxSem; s++) {
        const cList = extractSemesterCourses(pattern, s)
          .filter(line => !/Tamil|French|Hindi|Sanskrit|General English|Value Education|Environmental/i.test(line))
          .map(line => line.replace(/^- `([^`]+)` — /, '`$1` '))
          .slice(0, 4);
        if (cList.length) semSummaries.push(`- **Sem ${s}:** ${cList.join(' | ')}`);
      }
      if (semSummaries.length) {
        return {
          answer: `### ${label} — Core Subjects Overview\n${semSummaries.join('\n')}\n\n*(Ask for a specific semester, e.g. "Sem 1 B.Sc CS subjects", for the full list.)*`,
          sources: [src]
        };
      }
      if (wantBsc && !wantMca) {
        return { answer: `### B.Sc. CS (2025)\n${extractRelevantSnippet(DATA.csOverview.bsc2025Pattern, q, 480)}`, sources: ['2025_B_SC__COMPUTER_SCIENCE.pdf'] };
      }
    }

    // 11a. Dress Code
    if (/\bdress\s*code\b/i.test(q)) {
      return {
        answer:
          `### College Dress Code\n` +
          `- **General:** Simple, formal dress and proper grooming on campus.\n` +
          `- **Girls:** Saree with sleeved blouse, or churidar/salwar kameez (leggings & jeans not permitted) with sleeved long kurta and dupatta.\n` +
          `- **Boys:** Full formal pants with formal shirt (T-shirts and printed-text shirts not allowed).`,
        sources: ['Statutes-Ordinances-pertaining_to_Academics_pdf.pdf']
      };
    }

    // 11. CS Achievements & Events
    if (/\bachievements?\b/i.test(q) && /\b(cs|computer science|department|students)\b/i.test(q) && DATA.csOverview.achievements?.length) {
      return {
        answer:
          `### CS Department Achievements\n` +
          DATA.csOverview.achievements.slice(0, 5).map(a => `- ${a}`).join('\n'),
        sources: ['CS Department Profile']
      };
    }

    // 11b. CS Department History / Overview
    if (
      /\b(about|history|overview|profile|started|when)\b/i.test(q) &&
      /\b(cs|computer science|department)\b/i.test(q) &&
      !/\b(endowment|association|events?|achievements?|alumni|lectures?|e-?content|projects?|scholars?|faculty|placements?|syllabus)\b/i.test(q)
    ) {
      return {
        answer:
          `### Department of Computer Science — St. Joseph's College\n` +
          `- **Established:** 1983 (B.Sc. CS 1983, MCA 1984 — 1st Arts & Science College in India to offer MCA; M.Phil. & Ph.D. 2002)\n` +
          `- **Recognitions:** DST-FIST Sponsored & DBT-STAR Department\n` +
          `- **Motto:** "${DATA.csOverview.motto}"\n` +
          `- **HOD:** ${DATA.csOverview.hod}`,
        sources: ['CS Department Profile']
      };
    }

    // 12. General Fallback: Weighted BM25 Search + Focused Snippet Extraction
    const hits = searchChunks(q, 5);
    if (hits.length === 0) {
      return {
        answer: `No matching information found for **"${q}"**. Try asking about a CS faculty member, course code, placements, library, attendance, or CIA rules.`,
        sources: []
      };
    }

    const top = hits[0];
    const parts = [];
    const snip1 = extractRelevantSnippet(top.chunk.text, q, 460);
    parts.push(`### ${top.chunk.title.replace(/\s*\(\d+\/\d+\)$/, '')}\n${snip1}`);

    const usedSources = [top.chunk.source];
    // Include a concise 2nd snippet only if strongly relevant and from a different section
    if (hits[1] && hits[1].score >= top.score * 0.72 && hits[1].chunk.id !== top.chunk.id) {
      const snip2 = extractRelevantSnippet(hits[1].chunk.text, q, 260);
      if (snip2 && snip2.slice(0, 40) !== snip1.slice(0, 40)) {
        parts.push(`**${hits[1].chunk.title.replace(/\s*\(\d+\/\d+\)$/, '')}**\n${snip2}`);
        if (!usedSources.includes(hits[1].chunk.source)) usedSources.push(hits[1].chunk.source);
      }
    }

    return {
      answer: parts.join('\n\n'),
      sources: usedSources
    };
  }

  // Safe Lightweight Markdown Renderer
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatInline(str) {
    let s = escapeHtml(str);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return s;
  }

  function renderMarkdown(md) {
    const lines = md.replace(/\r/g, '').split('\n');
    const out = [];
    let inUl = false;
    let inOl = false;

    const closeLists = () => {
      if (inUl) { out.push('</ul>'); inUl = false; }
      if (inOl) { out.push('</ol>'); inOl = false; }
    };

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (!line.trim()) {
        closeLists();
        continue;
      }
      if (line.startsWith('#### ')) {
        closeLists();
        out.push(`<h4>${formatInline(line.slice(5))}</h4>`);
      } else if (line.startsWith('### ')) {
        closeLists();
        out.push(`<h3>${formatInline(line.slice(4))}</h3>`);
      } else if (line.startsWith('## ')) {
        closeLists();
        out.push(`<h3>${formatInline(line.slice(3))}</h3>`);
      } else if (/^(?:[-*]\s+|[•➢▪⮚]\s*)/.test(line.trim())) {
        if (inOl) { out.push('</ol>'); inOl = false; }
        if (!inUl) { out.push('<ul>'); inUl = true; }
        out.push(`<li>${formatInline(line.trim().replace(/^(?:[-*]\s+|[•➢▪⮚]\s*)/, ''))}</li>`);
      } else if (/^\d+\.\s+/.test(line.trim())) {
        if (inUl) { out.push('</ul>'); inUl = false; }
        if (!inOl) { out.push('<ol>'); inOl = true; }
        out.push(`<li>${formatInline(line.trim().replace(/^\d+\.\s+/, ''))}</li>`);
      } else if (line.trim().startsWith('> ')) {
        closeLists();
        out.push(`<blockquote>${formatInline(line.trim().slice(2))}</blockquote>`);
      } else {
        closeLists();
        out.push(`<p>${formatInline(line)}</p>`);
      }
    }
    closeLists();
    return out.join('');
  }

  function addResponse(query) {
    const q = query.trim();
    if (!q) return;

    const result = generateAnswer(q);

    const card = document.createElement('article');
    card.className = 'response-card';

    const questionEl = document.createElement('div');
    questionEl.className = 'response-question';
    questionEl.textContent = q;
    card.appendChild(questionEl);

    const bodyEl = document.createElement('div');
    bodyEl.className = 'response-body';
    bodyEl.innerHTML = renderMarkdown(result.answer);
    card.appendChild(bodyEl);

    if (result.sources && result.sources.length) {
      const sourceEl = document.createElement('footer');
      sourceEl.className = 'response-source';
      sourceEl.textContent = `Source: ${result.sources.join(', ')}`;
      card.appendChild(sourceEl);
    }

    resultsStack.prepend(card);
    resultsStack.hidden = false;
    shell.classList.add('has-result');

    searchInput.value = '';
    searchInput.focus();
  }

  searchForm.addEventListener('submit', e => {
    e.preventDefault();
    addResponse(searchInput.value);
  });

  // Expose helper for verification tests
  window.__SJC_TEST__ = { generateAnswer, searchChunks, findMatchingFaculty };
})();
