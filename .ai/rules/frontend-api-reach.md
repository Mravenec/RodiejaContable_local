---
description: Browser must reach Spring from the Vite origin — CORS and/or Vite proxy; no Network Error on Health
alwaysApply: true
---

# Frontend API reach (mandatory with GATE_HTTP)

`.http` 2xx from IntelliJ / curl is **not** enough for the React shell. The browser origin is Vite (`http://localhost:5173` or `http://127.0.0.1:5173`, preview `4173`), not Spring `8080`. Without CORS or a proxy, Axios shows **`Health status: unavailable (Network Error)`**.

## Backend (same checklist as first controller / Health)

When scaffolding `1.backend/<module_name>/`, add a CORS config that allows:

- `http://localhost:5173`
- `http://127.0.0.1:5173`
- `http://localhost:4173`
- `http://127.0.0.1:4173`

Methods used by the UI (at least GET, POST, PUT, PATCH, DELETE, OPTIONS). Do not invent product domains.

Example (package `com.<short>.<module_name>`):

```java
@Configuration
public class CorsConfig implements WebMvcConfigurer {
  @Override
  public void addCorsMappings(CorsRegistry registry) {
    registry.addMapping("/**")
      .allowedOrigins(
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173")
      .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
      .allowedHeaders("Authorization", "Content-Type");
  }
}
```

Keep PlantUML in the same checklist item if you add this class. When JWT is live, `Authorization` **must** be allowed (`.ai/rules/jwt-auth.md`).

## Frontend (same checklist as `services/` + Health page)

Prefer a **Vite proxy** so the UI calls same-origin `/health` or `/api`:

```ts
// vite.config.ts (Vite 5)
server: {
  proxy: {
    "/health": "http://127.0.0.1:8080",
    "/api": "http://127.0.0.1:8080",
  },
},
```

Axios `baseURL` should be `""` (same origin) when the proxy is used. If the UI calls `http://localhost:8080` directly, CORS **must** already be on.

## Testing / `build_ok`

Do **not** set `build_ok: true` if:

- `npm run build` failed, or
- With Spring **running**, the Health (or equivalent) page still shows Network Error / unavailable from the Vite origin.

Smoke: open the Vite URL, read the on-screen Health status, expect a live payload (not Network Error). Restart Spring if CORS was just added.

Skill: `.ai/skills/frontend-api-reach/SKILL.md` · HTTP gate: `.ai/rules/backend-http-gate.md` · UI density: `.ai/rules/progressive-disclosure.md`
