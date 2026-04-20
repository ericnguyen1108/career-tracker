// Career Tracker — Side Panel script

const fields = {
  urlDisplay: document.getElementById('link-display'),
  role: document.getElementById('role'),
  company: document.getElementById('company'),
  location: document.getElementById('location'),
  salary: document.getElementById('salary'),
  deadline: document.getElementById('deadline'),
  followUp: document.getElementById('follow-up'),
  stage: document.getElementById('stage'),
  notes: document.getElementById('notes'),
};

const statusEl = document.getElementById('status');
const saveBtn = document.getElementById('save-btn');
const dashboardLink = document.getElementById('dashboard-link');
const settingsLink = document.getElementById('settings-link');
const refreshLink = document.getElementById('refresh-link');
const configWarning = document.getElementById('config-warning');
const formDiv = document.getElementById('form');
const openSettingsBtn = document.getElementById('open-settings');
const starsEl = document.getElementById('stars');

let currentUrl = '';
let currentTabId = null;
let excitement = 0;

// ---------- Helpers ----------

function setStatus(msg, type = 'info') {
  statusEl.className = `status ${type}`;
  statusEl.textContent = msg;
  if (type === 'success') {
    setTimeout(() => (statusEl.textContent = ''), 3000);
  }
}

function setStars(n) {
  excitement = n;
  starsEl.querySelectorAll('.star').forEach((el) => {
    const v = parseInt(el.dataset.v, 10);
    el.classList.toggle('active', v <= n);
  });
}

starsEl.querySelectorAll('.star').forEach((el) => {
  el.addEventListener('click', () => {
    const v = parseInt(el.dataset.v, 10);
    setStars(v === excitement ? 0 : v);
  });
});

settingsLink.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

openSettingsBtn?.addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

refreshLink.addEventListener('click', (e) => {
  e.preventDefault();
  resetForm();
  loadCurrentTab();
});

function resetForm() {
  fields.role.value = '';
  fields.company.value = '';
  fields.location.value = '';
  fields.salary.value = '';
  fields.deadline.value = '';
  fields.followUp.value = '';
  fields.notes.value = '';
  setStars(0);
}

// ---------- Config ----------

chrome.storage.sync.get(['supabaseUrl', 'supabaseAnonKey', 'dashboardUrl'], (cfg) => {
  if (cfg.dashboardUrl) {
    dashboardLink.href = cfg.dashboardUrl;
  } else {
    dashboardLink.style.display = 'none';
  }
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    configWarning.style.display = 'block';
    formDiv.style.display = 'none';
    return;
  }
  loadCurrentTab();
});

// Re-scrape when user switches tabs or navigates
chrome.tabs.onActivated.addListener(() => loadCurrentTab());
chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.status === 'complete' && tab.active) loadCurrentTab();
});

// ---------- Load + Scrape ----------

async function loadCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  // Always start fresh — no stale data from previous tabs
  resetForm();

  currentTabId = tab.id;
  const tabUrl = tab.url || '';

  // Skip non-http pages
  if (!tabUrl.startsWith('http')) {
    fields.urlDisplay.textContent = 'Open a job listing to auto-fill';
    fields.urlDisplay.style.color = '#999';
    return;
  }

  // Set initial URL — will be normalized after scrape
  currentUrl = normalizeUrl(tabUrl);
  fields.urlDisplay.textContent = shortenUrl(currentUrl);
  fields.urlDisplay.style.color = '';

  setStatus('Reading job details…', 'info');

  // Try to scrape with up to 3 retries (LinkedIn is slow to load JD into right panel)
  let lastDebug = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: scrapeJobInfo,
      });
      const data = results?.[0]?.result;
      lastDebug = data;
      console.log(`[Career Tracker] attempt ${attempt}:`, data);

      if (data && (data.title || data.company)) {
        populateForm(data, tab.url);
        const filled = [data.title, data.company, data.location, data.salary, data.deadline].filter(Boolean).length;
        setStatus(`Auto-filled ${filled} field${filled === 1 ? '' : 's'} ✓ (v7)`, 'success');
        return;
      }

      if (attempt < 3) {
        await new Promise(r => setTimeout(r, 700));
      }
    } catch (err) {
      console.error(`[Career Tracker] scrape attempt ${attempt} failed:`, err);
      lastDebug = { error: err.message };
    }
  }

  // Show debug info so we can diagnose
  const debugInfo = lastDebug ? JSON.stringify(lastDebug, null, 2).slice(0, 600) : '(no data)';
  console.log('[Career Tracker] FINAL DEBUG:', lastDebug);
  setStatus(`Couldn't auto-fill (v7). Open DevTools console for details. Got: ${debugInfo.slice(0, 200)}`, 'info');
}

function shortenUrl(url) {
  try {
    const u = new URL(url);
    let path = u.pathname;
    if (path.length > 50) path = path.slice(0, 50) + '…';
    return u.hostname.replace(/^www\./, '') + path;
  } catch {
    return url;
  }
}

function normalizeUrl(url) {
  // Convert LinkedIn search-with-currentJobId URL to canonical /jobs/view/ID format
  try {
    const u = new URL(url);
    if (u.hostname.includes('linkedin.com')) {
      // Pattern A: linkedin.com/jobs/view/<id>
      const viewMatch = u.pathname.match(/\/jobs\/view\/(\d+)/);
      if (viewMatch) {
        return `https://www.linkedin.com/jobs/view/${viewMatch[1]}/`;
      }
      // Pattern B: linkedin.com/jobs/.../?currentJobId=<id>
      const jobId = u.searchParams.get('currentJobId');
      if (jobId) {
        return `https://www.linkedin.com/jobs/view/${jobId}/`;
      }
    }
    // Strip tracking params for cleaner URL
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'trk', 'trackingId', 'refId', 'src', 'referer'].forEach(p => u.searchParams.delete(p));
    return u.toString();
  } catch {
    return url;
  }
}

function populateForm(data, originalTabUrl) {
  // If LinkedIn returned a job ID via DOM, prefer that for canonical URL
  if (data.linkedinJobId) {
    currentUrl = `https://www.linkedin.com/jobs/view/${data.linkedinJobId}/`;
    fields.urlDisplay.textContent = shortenUrl(currentUrl);
  }
  if (data.title) fields.role.value = data.title;
  if (data.company) fields.company.value = data.company;
  if (data.location) fields.location.value = data.location;
  if (data.salary) fields.salary.value = data.salary;
  if (data.deadline) fields.deadline.value = data.deadline;
}

// ---------- SCRAPE function (runs in page context) ----------

async function scrapeJobInfo() {
  const url = location.href;
  const out = {
    title: '',
    company: '',
    location: '',
    salary: '',
    deadline: '',
    jdText: '',
    linkedinJobId: '',
  };

  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

  function firstText(...selectors) {
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && clean(el.textContent)) return clean(el.textContent);
    }
    return '';
  }

  function firstAttr(attr, ...selectors) {
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      const v = el?.getAttribute(attr);
      if (v) return v.trim();
    }
    return '';
  }

  function getJdBody() {
    const candidates = [
      // LinkedIn — modern selectors
      '.jobs-description__container .jobs-description-content__text',
      '.jobs-description-content__text',
      '.jobs-description__content',
      '.jobs-box__html-content',
      '#job-details',
      '.show-more-less-html__markup',
      // Greenhouse / Ashby / Lever / generic
      '.opening',
      '.posting',
      '[class*="jobDescription" i]',
      '[class*="JobDescription"]',
      '[data-automation-id="jobPostingDescription"]',
      'main',
    ];
    for (const sel of candidates) {
      const el = document.querySelector(sel);
      if (el && el.innerText && el.innerText.length > 200) return el.innerText;
    }
    return document.body.innerText;
  }

  try {
    // ============== LINKEDIN ==============
    if (url.includes('linkedin.com/jobs')) {
      // ---- Job ID (from URL or DOM) ----
      const viewMatch = url.match(/\/jobs\/view\/(\d+)/);
      const queryMatch = url.match(/[?&]currentJobId=(\d+)/);
      out.linkedinJobId =
        (viewMatch && viewMatch[1]) ||
        (queryMatch && queryMatch[1]) ||
        firstAttr('data-job-id', '[data-job-id]') ||
        '';

      // ---- Helper to parse the "Company hiring Title in Location | LinkedIn" pattern ----
      function parseOgTitle(ogTitle) {
        if (!ogTitle) return null;
        const cleanedOg = ogTitle.replace(/\s*\|\s*LinkedIn.*$/i, '').trim();
        const m = cleanedOg.match(/^(.+?)\s+hiring\s+(.+?)\s+in\s+(.+?)$/i);
        if (m) return { company: clean(m[1]), title: clean(m[2]), location: clean(m[3]) };
        const m2 = cleanedOg.match(/^(.+?)\s+hiring\s+(.+?)$/i);
        if (m2) return { company: clean(m2[1]), title: clean(m2[2]), location: '' };
        return null;
      }

      // ---- PRIMARY: ALWAYS fetch the canonical SEO URL with GoogleBot UA ----
      // The logged-in og:title gets personalized by LinkedIn ("Andy L. | LinkedIn"
      // shows the user's profile name). With Googlebot UA, LinkedIn serves the
      // SEO version with structured "Company hiring Title in Location | LinkedIn" og:title.
      if (out.linkedinJobId) {
        const canonicalUrl = `https://www.linkedin.com/jobs/view/${out.linkedinJobId}/`;
        // Try two modes in order; first success wins
        const attempts = [
          { credentials: 'omit', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' } },
          { credentials: 'include' },
        ];
        for (const attemptOpts of attempts) {
          try {
            const resp = await fetch(canonicalUrl, attemptOpts);
            out._fetchStatus = resp.status;
            if (!resp.ok) continue;
            const html = await resp.text();
            const ogMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
            if (!ogMatch) {
              out._fetchDebug = 'no og:title in response';
              continue;
            }
            out._rawOgTitle = ogMatch[1];
            const fetched = parseOgTitle(ogMatch[1]);
            if (fetched && fetched.title) {
              out.company = fetched.company;
              out.title = fetched.title;
              out.location = fetched.location;
              const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
              if (descMatch) out.jdText = descMatch[1].slice(0, 5000);
              break; // success — stop trying
            } else {
              out._fetchDebug = `og:title didn't match "X hiring Y": ${ogMatch[1].slice(0, 80)}`;
            }
          } catch (fetchErr) {
            out._fetchDebug = `fetch error: ${fetchErr.message}`;
            console.warn('[Career Tracker] canonical fetch failed:', fetchErr);
          }
        }
      }

      // ---- SECONDARY: og:title from current page (only if canonical fetch missed) ----
      if (!out.title) {
        const ogTitle = firstAttr('content',
          'meta[property="og:title"]',
          'meta[name="og:title"]',
          'meta[name="twitter:title"]'
        );
        const parsed = parseOgTitle(ogTitle);
        // Reject if og:title parses to a single name like "Andy L." (LinkedIn's personalised title)
        // ONLY accept if the "X hiring Y" pattern matched (meaning parsed.title is the role)
        if (parsed && parsed.title && !/^\d+\s+jobs/i.test(parsed.title)) {
          out.company = parsed.company;
          out.title = parsed.title;
          out.location = parsed.location;
        }
      }

      // ---- FALLBACK 1: DOM scrape (only fills empty fields, scoped to job container) ----
      if (!out.title) {
        out.title = firstText(
          '.job-details-jobs-unified-top-card__job-title h1',
          '.job-details-jobs-unified-top-card__job-title',
          '.jobs-unified-top-card__job-title',
          '.topcard__title',
          '.top-card-layout__title',
          'main .top-card-layout__title',
          'main h1.t-24'
        );
      }

      // ---- FALLBACK 2: Parse the top-card text block (most reliable!) ----
      // LinkedIn's job page top-card renders as plain text in a predictable order:
      //   Company Name
      //   Job Title
      //   Location · posted ago · applicants
      // Find the top-card container and parse its first 3 text lines.
      if (!out.title || !out.company) {
        const topCardSelectors = [
          '.job-details-jobs-unified-top-card__content-container',
          '.job-details-jobs-unified-top-card',
          '.jobs-unified-top-card',
          '.topcard',
          '.top-card-layout',
          'main',
        ];
        for (const sel of topCardSelectors) {
          const el = document.querySelector(sel);
          if (!el) continue;
          const lines = el.innerText
            .split('\n')
            .map(l => clean(l))
            .filter(l => l && l.length > 0 && l.length < 200);
          if (lines.length < 3) continue;

          // Find the first line that looks like a location (contains "·" and common geo words)
          const locIdx = lines.findIndex(l =>
            /·/.test(l) && /united|england|london|new york|san francisco|california|kingdom|states|ireland|germany|france|remote|hybrid|on-site/i.test(l)
          );

          if (locIdx >= 2) {
            // Line before location = title; line before that = company
            if (!out.title) out.title = lines[locIdx - 1];
            if (!out.company) out.company = lines[locIdx - 2];
            if (!out.location) {
              out.location = clean(lines[locIdx].split('·')[0]);
            }
            break;
          }
        }
      }
      if (!out.company) {
        out.company = firstText(
          '.job-details-jobs-unified-top-card__company-name a',
          '.job-details-jobs-unified-top-card__company-name',
          '.jobs-unified-top-card__company-name a',
          '.jobs-unified-top-card__company-name',
          'a.topcard__org-name-link',
          '.topcard__org-name-link'
        );
      }
      if (!out.location) {
        let locText = firstText(
          '.job-details-jobs-unified-top-card__primary-description-container',
          '.jobs-unified-top-card__primary-description',
          '.topcard__flavor--bullet'
        );
        if (locText) {
          out.location = clean(locText.split('·')[0]);
        }
      }

      // ---- Salary — look in the insights pill area ----
      out.salary = firstText(
        '[class*="job-insight"][class*="salary" i]',
        '.jobs-unified-top-card__job-insight'
      );
      if (!out.salary) {
        document.querySelectorAll('[class*="job-insight"], li[class*="insight"]').forEach((el) => {
          const t = clean(el.textContent);
          if (/[£$€]/.test(t) && !out.salary && t.length < 60) out.salary = t;
        });
      }

      // ---- JSON-LD JobPosting (sometimes present, very accurate) ----
      try {
        document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
          try {
            const j = JSON.parse(s.textContent);
            const arr = Array.isArray(j) ? j : [j];
            for (const item of arr) {
              if (item['@type'] === 'JobPosting') {
                if (!out.title && item.title) out.title = clean(item.title);
                if (!out.company && item.hiringOrganization?.name) out.company = clean(item.hiringOrganization.name);
                if (!out.location && item.jobLocation?.address) {
                  const a = item.jobLocation.address;
                  out.location = clean([a.addressLocality, a.addressRegion, a.addressCountry].filter(Boolean).join(', '));
                }
                if (!out.salary && item.baseSalary?.value) {
                  const v = item.baseSalary.value;
                  const c = item.baseSalary.currency || '';
                  out.salary = `${c} ${v.minValue || ''}-${v.maxValue || ''}`.trim();
                }
                if (!out.deadline && item.validThrough) {
                  const d = new Date(item.validThrough);
                  if (!isNaN(d.getTime())) out.deadline = d.toISOString().slice(0, 10);
                }
              }
            }
          } catch {}
        });
      } catch {}
    }
    // ============== GREENHOUSE ==============
    else if (url.includes('greenhouse.io')) {
      out.title = firstText('h1.section-header', 'h1.app-title', 'h1');
      out.company = firstText('.company-name', '[class*="CompanyName"]')
        .replace(/^at\s+/i, '');
      if (!out.company) {
        out.company = clean(document.title.split(' at ')[1] || '');
      }
      out.location = firstText('.location', '[class*="Location"]', '.job__location');
    }
    // ============== ASHBY ==============
    else if (url.includes('ashbyhq.com')) {
      out.title = firstText('h1', 'h2._title_12ylk_29', '[class*="title" i]');
      out.company =
        clean(document.title.split(' @ ')[1]) ||
        clean(document.title.split(' | ')[1]) ||
        '';
      out.location = firstText('[class*="Location"]', '[class*="location"]');
    }
    // ============== LEVER ==============
    else if (url.includes('lever.co')) {
      out.title = firstText('.posting-headline h2', '.posting-headline', 'h2');
      out.company =
        document.querySelector('.main-header-logo img')?.alt ||
        clean(document.title.split(' - ')[0]) ||
        '';
      out.location = firstText('.posting-categories .location', '.location');
    }
    // ============== WELLFOUND ==============
    else if (url.includes('wellfound.com') || url.includes('angel.co')) {
      out.title = firstText('h1');
      out.company = firstText('a[href^="/company/"]', 'h2 a');
      out.location = firstText('[class*="location"]', '[class*="Location"]');
    }
    // ============== WORKDAY ==============
    else if (url.includes('myworkdayjobs.com')) {
      out.title = firstText('[data-automation-id="jobPostingHeader"]', 'h1');
      out.location = firstText('[data-automation-id="locations"]');
      out.company = location.hostname.split('.')[0];
    }
    // ============== FALLBACK ==============
    else {
      out.title = firstText('h1') || document.title;
      const parts = document.title.split(/[-—|@]/);
      if (parts.length > 1) out.company = clean(parts[1]);
    }

    // ---- JD text for salary + deadline regex ----
    const body = getJdBody();
    out.jdText = body.slice(0, 5000);

    // Salary — from JD. Only accept matches that look like real salaries
    // (avoid false positives like "$13 million deal" or "$100 bonus")
    if (!out.salary) {
      // Pattern 1: range like "£45k-£65k" or "$120,000 - $150,000"
      const rangeRe = /(?:£|\$|€|US\$|EUR|GBP|USD)\s?[\d,]+(?:\.\d+)?\s?(?:k|K)?\s*[-–—to]+\s*(?:£|\$|€|US\$)?\s?[\d,]+(?:\.\d+)?\s?(?:k|K|per\s?annum|p\.?a\.?|\/year|\/yr|year|annually)?/i;
      // Pattern 2: single value with explicit annual indicator ("£50k per annum", "$80,000/year")
      const singleRe = /(?:£|\$|€|US\$|EUR|GBP|USD)\s?[\d,]+(?:\.\d+)?\s?(?:k|K)\b(?!\s*(?:million|M\b|billion|B\b))|(?:£|\$|€|US\$|EUR|GBP|USD)\s?[\d,]{5,}(?:\.\d+)?(?:\s?\/\s?(?:year|yr|annum)|\s?per\s?annum|\s?p\.?a\.?|\s?annually|\s?\/year)/i;

      const rangeMatch = body.match(rangeRe);
      const singleMatch = !rangeMatch && body.match(singleRe);
      const match = rangeMatch || singleMatch;
      if (match) {
        const candidate = clean(match[0]);
        // Sanity check: reject matches shorter than 5 chars (like "$13")
        // or that contain "million"/"billion" (deal values, not salary)
        if (candidate.length >= 5 && !/million|billion|\bm\b|\bb\b/i.test(candidate)) {
          out.salary = candidate;
        }
      }
    }

    // Deadline
    const deadlineRe = /(?:apply by|application deadline|closes?(?:\s+on)?|deadline)[:\s]+([A-Z][a-z]+\s+\d{1,2},?\s+\d{4}|\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+[A-Z][a-z]+\s+\d{4})/i;
    const dm = body.match(deadlineRe);
    if (dm) {
      const parsed = new Date(dm[1]);
      if (!isNaN(parsed.getTime())) {
        out.deadline = parsed.toISOString().slice(0, 10);
      }
    }

    // Location fallback
    if (!out.location) {
      const locRe = /location[:\s]+([A-Z][a-zA-Z\s,]+?)(?:[\.\n]|$)/i;
      const lm = body.match(locRe);
      if (lm) out.location = clean(lm[1]).slice(0, 80);
    }
  } catch (e) {
    console.error('[Career Tracker] scrape error:', e);
  }

  return out;
}

// ---------- Save ----------

saveBtn.addEventListener('click', async () => {
  const company = fields.company.value.trim();
  const role = fields.role.value.trim();

  if (!company || !role || !currentUrl) {
    setStatus('Please fill Company, Role, and make sure URL is loaded.', 'error');
    return;
  }

  saveBtn.disabled = true;
  setStatus('Saving…', 'info');

  try {
    const cfg = await new Promise((resolve) => {
      chrome.storage.sync.get(['supabaseUrl', 'supabaseAnonKey'], resolve);
    });
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
      throw new Error('Supabase not configured.');
    }

    // Re-grab JD from page for richer storage
    let jdText = '';
    try {
      const res = await chrome.scripting.executeScript({
        target: { tabId: currentTabId },
        func: () => document.body.innerText.slice(0, 8000),
      });
      jdText = res?.[0]?.result || '';
    } catch {}

    const salaryRaw = fields.salary.value.trim();
    const { min, max, currency } = parseSalary(salaryRaw);

    const job = {
      company,
      role,
      url: currentUrl,
      location: fields.location.value.trim() || null,
      salary_raw: salaryRaw || null,
      salary_min: min,
      salary_max: max,
      salary_currency: currency,
      deadline: fields.deadline.value || null,
      follow_up_date: fields.followUp.value || null,
      stage: fields.stage.value,
      excitement: excitement || null,
      notes: fields.notes.value.trim() || null,
      jd_text: jdText || null,
      source: 'extension',
    };

    const res = await fetch(`${cfg.supabaseUrl}/rest/v1/jobs`, {
      method: 'POST',
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(job),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `HTTP ${res.status}`);
    }

    setStatus(`✓ Saved to tracker!`, 'success');
  } catch (err) {
    setStatus(`✗ ${err.message}`, 'error');
  } finally {
    saveBtn.disabled = false;
  }
});

function parseSalary(raw) {
  if (!raw) return { min: null, max: null, currency: 'GBP' };

  const currency = raw.includes('$') ? 'USD' : raw.includes('€') ? 'EUR' : 'GBP';

  const nums = [];
  const re = /([\d,]+(?:\.\d+)?)\s?([kK]?)/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    let n = parseFloat(m[1].replace(/,/g, ''));
    if (m[2]?.toLowerCase() === 'k') n *= 1000;
    if (n > 100) nums.push(n);
  }

  if (nums.length === 0) return { min: null, max: null, currency };
  if (nums.length === 1) return { min: null, max: nums[0], currency };
  return { min: Math.min(...nums), max: Math.max(...nums), currency };
}
