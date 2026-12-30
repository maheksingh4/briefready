# BriefReady

**Turn messy requests into verified, editable briefs — zero silent assumptions.**

Built solo by **Mahek Singh** (B.Tech Electrical Engineering, IIT Delhi) for the **HackTheFuture Hackathon**.

- **Live Demo:** *(Paste your Vercel URL here after deploying)*
- **Repository:** https://github.com/maheksingh4/briefready

## The Problem
Freelancers, students, and event organizers (like coordinating IIT Delhi society workshops and fests) frequently receive vague, incomplete requests over WhatsApp and email—packed with subjective phrases like *"modern"*, *"simple"*, *"ASAP"*, or *"will reply soon"*. Starting work on silent assumptions leads to scope creep, missed deadlines, and awkward follow-ups.

## Key Features
- **Verbatim Vague-Term Highlighting:** Flags subjective or open-ended wording directly inside the original message with hover explanations.
- **Quote-Verification Guardrail:** Runs an exact-substring check to verify that every extracted quote genuinely exists in the original client request.
- **Structured Review:** Categorizes requirements into *Deliverables, Features, Timeline, Content, Budget,* and *Definition of Done* with **Confirmed / Unclear / Missing** badges and an Ambiguity Risk Score.
- **Editable Brief & Checklist:** Marks missing items explicitly as *"To be confirmed"* — resolving any field automatically removes it from the open client questions list.
- **Dual-Mode Client Export:** Switches between a **Formal Email** and **Casual WhatsApp** tone with one-click copy.
- **Local Status & Follow-up Tracker:** Saves drafts and statuses (`Drafted` → `Sent (Awaiting Reply)` → `Replied` → `Confirmed`) in browser `localStorage` with a polite follow-up nudge generator.

## Tech Stack
- **Frontend:** React, TypeScript, Vite
- **Styling:** Lightweight inline CSS (zero external UI dependencies)
- **Persistence:** Browser `localStorage` (zero backend required)
- **Deployment:** GitHub + Vercel

## Run Locally
```bash
git clone [https://github.com/maheksingh4/briefready.git](https://github.com/maheksingh4/briefready.git)
cd briefready
npm install
npm run dev