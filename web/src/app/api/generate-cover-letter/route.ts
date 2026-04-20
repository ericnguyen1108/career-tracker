import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { GoogleGenerativeAI } from '@google/generative-ai'

// Eric's profile context — bundled at build time so no runtime filesystem reads
const CANDIDATE_CONTEXT = `# Candidate: Eric Nguyen

## Headline
Finance professional with VC founding experience, investor relations expertise, and applied AI skills.

## Current Position
London, United Kingdom (eligible for UK/US visa sponsorship)

## Exit Story
Co-founded the UK's first student-led VC fund (Strand Ventures), built investor relations from scratch
connecting 120+ LPs and 20 Family Offices. Combines hands-on investment experience across VC, PE, and
private banking with technical AI engineering capabilities — a rare bridge between finance and technology.

## Superpowers
- Investor relations & LP fundraising (built IR department from zero, on track to GBP 1M)
- Relationship management with HNW/UHNW clients (95% retention at Moneta Capital)
- Cross-border deal flow & international network (5 global VC partnerships, events across 3 continents)
- Applied AI builder (full-stack industrial management system, agentic AI with voice/vision)
- Client-facing sales excellence (56 meetings booked at IBC, company record)

## Education
King's College London — BSc (Hons), Economics and Management — Sep 2022 to Jun 2025
- AI Library representative: pitched 'AI Educational Use Cases Library' to HSBC and Google leaders
- First Prized Investment Thesis: led analysis of 12 investment portfolios

## Experience

### Strand Ventures (Oct 2024 - May 2025)
Founder & Head of Investor Relations — Co-founded UK's first fully student-led VC Fund.
- On track to raise GBP 1M; engaged 120+ Limited Partners and 20 Family Offices within first 3 months
- Established 5 official partnerships: S2S Ventures (CH), Dakota Venture Group (US), Front Row Ventures (CA),
  First Momentum Ventures (DE), G. Ventures (FR)

### King's Angels Network (Jul 2025 - Present)
Vice President — Led global KCL alumni angel network
- Organised 3 in-person + 4 online events across North America, APAC, EMEA
- 200+ attendees, connected 40 startups for cross-border deal flow

### Bending Spoons (Jun 2025 - Feb 2026)
Sales & Account Manager (Brightcove) — London
- 56 one-on-one prospect meetings at IBC (company record)
- Designed social selling sales strategy that doubled response rates and opportunity creation
- Led cross-functional development of an AI "Demo Builder" app — now used globally, boosting engagement 67%

### Moneta Capital Partners (Aug 2023 - Apr 2024)
Business Development & Investor Relations Intern — Singapore
- 95% HNW client retention during internship; prepared client reviews with Managing Partner
- Comprehensive research on establishing a family office in Singapore for an UHNW client; introductions to UBS
- Successful pitch to OCBC Bank → $1M investment secured
- Strategic partnerships with 14 startups; 17 high-impact investments across Vietnam's Agricultural,
  Biomedical, and Construction sectors ($5M projected returns)

### Strategic Years Holdings (Jun 2023 - Aug 2023)
Private Equity Summer Intern — Hong Kong SAR
- 20+ client meetings, 2 new UHNW client acquisitions, onboarded 5 clients (cut onboarding time 20%)
- Spearheaded Southeast Asia wealth management networking event (4.7/5 rating)
- Led team developing financial models for $70M Gogoro investment — recognised by HK VC & PE Association

### British Chamber of Commerce (Feb 2022 - May 2022)
Trade Services Intern — Ho Chi Minh City
- Organised 'CONNECT THE DOTS 2022': 150+ UK alumni with industry leaders from PwC and Standard Chartered

## Skills
AI: Prompt Engineering, Agentic AI, LLM workflow automation, voice/vision systems, AI product prototyping
Engineering: Full-stack (Flask, React), DigitalOcean deployment, API integration
Finance: Investor relations, fundraising, HNW/UHNW client management, financial modelling, deal analysis

## Target Roles (priority order)
1. VC Analyst / Associate  (top priority)
2. Investor Relations Associate / Manager  (top priority)
3. Founder Associate / Chief of Staff (fintech, AI, deeptech, robotics)  (top priority)
4. Private Equity Analyst / Associate
5. Private Banking / Wealth Management Associate

## Deal-breakers
- NO cold outreach / cold calling — client-facing warm-introduction roles only
- Must be client-facing or relationship-focused`

export async function POST(req: Request) {
  try {
    const { jobId } = await req.json()
    if (!jobId) {
      return NextResponse.json({ error: 'Missing jobId' }, { status: 400 })
    }

    const geminiKey = process.env.GEMINI_API_KEY
    if (!geminiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY not configured on server' },
        { status: 500 }
      )
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Fetch the job
    const { data: job, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('id', jobId)
      .single()

    if (error || !job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 })
    }

    const genAI = new GoogleGenerativeAI(geminiKey)
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.7,
      },
    })

    const prompt = `You are writing a cover letter for Eric Nguyen applying to the following role.

${CANDIDATE_CONTEXT}

# Job Posting

Company: ${job.company}
Role: ${job.role}
Location: ${job.location || 'N/A'}
Salary: ${job.salary_raw || 'N/A'}

JD excerpt:
${(job.jd_text || '').slice(0, 4000)}

# Instructions

Write a compelling cover letter (≤ 350 words) that:
1. Opens with a specific hook about why this role/company (NOT generic praise)
2. Highlights the 2 most relevant proof points from Eric's experience for this role
3. Shows he understands the company's stage / mission
4. Closes with a confident ask for a conversation

Tone: sharp, specific, confident. NOT corporate-speak. NO clichés ("passionate", "proven track record", "results-oriented", "leveraged", "synergies"). Vary sentence length.

Format: plain text. Start with "Dear Hiring Team," or similar. Sign off as "Eric Nguyen". Do NOT use markdown formatting.

Return ONLY the cover letter text, no preamble, no explanation.`

    const result = await model.generateContent(prompt)
    const coverLetter = result.response.text().trim()

    return NextResponse.json({ coverLetter })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    console.error('Cover letter generation failed:', err)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
