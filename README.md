# Career Compass

Career Compass combines React/TypeScript, a Spring Boot API, PostgreSQL/pgvector, private S3 document storage, and a Python/LangChain career copilot. Connect the Career board to save applications, upload career documents, and ask Compy questions with source references. The application is deployed on AWS in Canada Central, with infrastructure defined in Terraform. Follow the deployment guide to configure your own account.

- [Run the new backend](docs/backend-setup.md)
- [AWS deployment](docs/aws-deployment.md)
- [Architecture and implementation roadmap](docs/architecture.md)
- [Personal accounts and Google sign-in](docs/personal-accounts.md)
- [Contact email with Resend](docs/contact-email.md)

The study room includes flashcard sets and active-recall practice. My Day combines priority tasks, follow-up reminders, and focus sessions with a daily goal. The career board supports search, filters, and editing. Compy, a small dinosaur sidekick, opens from any page for study and career questions. Guest mode works immediately; personal accounts sync study data separately from the secure career workspace.

The browser-only demo below continues to work without Java or a database.

A **useful everyday web app** that helps you:
- Plan your day with **tasks + Pomodoro focus**
- Track **job applications** (status, notes, next follow-up)
- Pull **fresh career resources** via public APIs (GitHub + quotes)
- Ask the **Career Copilot** about your applications, resumes, job descriptions, and project notes

Built with modern, resume-friendly skills:
- React + TypeScript + Vite
- Tailwind CSS (responsive UI)
- React Router
- TanStack Query (data fetching + caching)
- Zustand (state management) + LocalStorage persistence
- Zod + React Hook Form (validation)
- Spring Boot, Spring Security/OIDC, JDBC, Flyway, PostgreSQL/pgvector
- Python/FastAPI, LangChain, embeddings, and source-backed retrieval
- AWS S3, RDS, Cognito, ECS/Fargate, Secrets Manager, CloudWatch; Terraform and Docker
- Express supports the original browser-only assistant during migration
- Vitest unit tests + ESLint/Prettier

## Quick start

```bash
npm install
cp .env.example .env # only if .env does not already exist
# (optional) set OPENAI_API_KEY in .env
npm run dev
```

- Web: http://localhost:5173  
- API: http://localhost:8787

## Deploy the browser-only demo

You can deploy the frontend to Vercel/Netlify:
```bash
npm run build
```

If you want AI in production, deploy the `/server` folder as a small Node service
(Render/Fly.io/etc.) and update the frontend `API_BASE_URL` in `src/lib/config.ts`.

That standalone setup supports only the original generic helper. For server-backed applications, document storage, Cognito login, and the LangChain copilot, use the [AWS deployment guide](docs/aws-deployment.md) with the same-origin web/API configuration.

## Project structure

- `src/pages`  -  Home, My day, Study room, Career board, Account, Resources, Contact
- `src/ui`  -  reusable UI, Compy, focus timer, and account study sync
- `src/store`  -  Zustand stores (tasks, study, pomodoro, applications, accounts)
- `src/lib`  -  helpers, storage, config, API client
- `server/`  -  Express API (`/api/ai/chat`, `/api/contact`)
- `api/contact.js`  -  Vercel contact email function

## Notes

- Browser mode requires no database. Applications can also be saved to the Spring Boot/PostgreSQL backend; see the setup guide above.
- Guest study data uses LocalStorage; personal accounts sync tasks, study sets, focus history, and goals through Spring Boot. Connected career workspaces use the LangChain copilot; local browser mode uses the Express helper.

## License
MIT
