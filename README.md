# Screenshot Precision

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c1a8ee94-3313-4050-8117-780c8729869a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

cat > README.md <<'EOF'
# SkillSpeak – Voice to Opportunity

**Speak your skills. Discover your opportunities.**

SkillSpeak is a voice-first job discovery experience designed to help people turn the skills they speak into structured candidate profiles and relevant career opportunities.

Built for the **Scaler × Wispr Flow – India Runs on Voice Hackathon 2026**.

## The Problem

Many job seekers find it difficult to express their skills, experience, and career interests in a structured way. Traditional job platforms often require lengthy manual forms and keyword-based searches.

## Our Solution

SkillSpeak makes job discovery more conversational. Users can speak about their skills and experience, review and edit the resulting information, and discover relevant sample job opportunities.

## Key Features

- **Voice-first experience:** Speak instead of filling lengthy forms.
- **Language selection:** Hindi and English interaction options.
- **Speech recognition:** Browser-based voice input where supported.
- **Editable transcript:** Review and correct recognized text.
- **Candidate profile:** Convert spoken information into a structured profile.
- **Job matching:** Discover relevant opportunities with understandable match explanations.
- **Voice responses:** Hear job recommendations through browser speech synthesis.
- **Demo fallback:** Explore the experience even when microphone access or speech recognition is unavailable.
- **Sample job dataset:** Includes illustrative Indian job opportunities for demonstration.

> **Demo data notice:** Sample jobs and matching results are illustrative. They are not live vacancies or actual employer listings.

## How It Works

1. Select your preferred language.
2. Speak about your skills, experience, and interests.
3. Review and edit the transcript.
4. Generate and confirm your candidate profile.
5. Explore matched sample opportunities.
6. Listen to recommendations using voice output.

## Technology Stack

- React 19
- TypeScript
- TanStack Start and TanStack Router
- Vite
- Tailwind CSS
- Browser Speech Recognition API
- Browser Speech Synthesis API
- Vitest and Testing Library
- Nitro with Cloudflare Workers deployment preset

## Run Locally

### Prerequisites

- [Bun](https://bun.sh/)
- Git
- A modern browser

### Installation

```bash
git clone https://github.com/Amisha-Yadav-10/skillspeak-voice-to-opportunity.git
cd skillspeak-voice-to-opportunity
bun install --frozen-lockfile
bun run dev
```

Open the local URL displayed in your terminal.

Microphone access requires browser permission. Speech recognition support varies by browser; use the demo fallback if it is unavailable.

## Build and Test

Production build:

```bash
bun run build
```

Run automated tests:

```bash
bun run test
```

Run lint checks:

```bash
bun run lint
```

Format source files:

```bash
bun run format
```

## Docker

Build and start the container:

```bash
docker compose up --build
```

Open:

`http://localhost:8787`

Stop the container:

```bash
docker compose down
```

The container runs the generated Cloudflare Worker locally using Wrangler.

## Deployment

The application is configured with Nitro's Cloudflare Module preset.

Build the application:

```bash
bun run build
```

Deploy the prebuilt output using Nitro:

```bash
bunx nitro deploy --prebuilt
```

Cloudflare account access and deployment configuration are required.

## Environment Variables

The current demo does not require API keys or external service credentials.

See `.env.example` for the environment configuration placeholder.

## Project Structure

```text
src/
├── components/
│   └── ui/
├── hooks/
├── lib/
│   └── skillspeak/
│       ├── jobs.ts
│       ├── matching.ts
│       ├── profile.ts
│       ├── speech-recognition.ts
│       └── types.ts
├── routes/
│   ├── api/
│   └── index.tsx
├── test/
└── server.ts

public/
Dockerfile
docker-compose.yml
README.md
```

## Limitations and Future Scope

- Current job listings are sample data, not live vacancies.
- Speech recognition depends on browser support and permissions.
- Matching currently uses application-side logic and sample data.
- Future versions can integrate live job APIs, verified employer listings, multilingual speech processing, and secure candidate data storage.

## Hackathon Submission

**Project:** SkillSpeak – Voice to Opportunity  
**Tagline:** Speak your skills. Discover your opportunities.  
**Developer:** Amisha Yadav

---

Made with the belief that finding opportunities should start with a conversation.
EOF

