# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in this project, please **do not** open a public issue. Instead, email the maintainer directly with details so it can be fixed before disclosure.

## Scope

This project is a personal job-search tool. It is **not designed for multi-tenant or commercial use**. The default Supabase Row Level Security policy is "allow all" for the anon key — appropriate for single-user mode where the anon key is treated as a personal secret.

If you fork this and intend to support multiple users:
- Add Supabase Auth and per-user RLS policies on the `jobs` table
- Move the Gemini API key out of the client and proxy through the Next.js API route
- Add rate limiting on the cover-letter endpoint

## Job-board scraping disclaimer

The Chrome extension reads publicly visible content from career pages (LinkedIn, Greenhouse, Ashby, Lever, etc.) when **you** open them in your own browser. This is the same data your eyes see.

It is **not** a bulk-scraping bot — it only reads the page when you click the extension icon, with rate limits to remain respectful of the source.

You are responsible for using this tool in compliance with each platform's Terms of Service. If you intend to use this commercially or at scale, obtain proper agreements from the data providers first.
