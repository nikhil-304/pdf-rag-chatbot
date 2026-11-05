# Dependency Upgrade Notes

Audit date: 2026-12-14. Runtime used for the audit: Python 3.14.2, Node with npm.

## Already applied

### Backend: Gemini SDK migration
`google-generativeai` is deprecated and no longer receives fixes. It was replaced with `google-genai`.

| File | Change |
|---|---|
| `backend/requirements.txt` | `google-generativeai>=0.8.0` replaced by `google-genai>=1.0.0` |
| `backend/app.py` | `from google import genai` and `genai_client = genai.Client(api_key=api_key)` |
| `backend/app.py` (`/chat`) | `genai_client.models.generate_content(model="gemini-2.5-flash-lite", contents=prompt)` |

### Frontend: safe patch/minor bumps (`npm update`)
autoprefixer 10.7.1, postcss 8.5.35, lenis 1.3.30, tailwindcss 3.4.19, vite 5.4.21. Only `package-lock.json` changed, because `package.json` uses caret ranges. `npm run build` passes.

## Postponed (optional major upgrades)
Nothing is broken on the current versions. Do these only when there is a reason, and re-test the UI visually afterwards.

| Package | Current | Latest | Notes |
|---|---|---|---|
| react / react-dom | 18.3.1 | 19.3.1 | Check framer-motion and lucide-react compatibility first |
| tailwindcss | 3.4.19 | 4.3.5 | New config and CSS import model; `tailwind.config.js` and `postcss.config.js` need migrating |
| vite | 5.4.21 | 8.4.3 | Needs a newer Node; update `@vitejs/plugin-react` together with it |
| @vitejs/plugin-react | 4.7.0 | 6.3.1 | Tied to the Vite version |
| framer-motion | 14.14.0 | 15.0.2 | Review the changelog for animation API changes |
| lucide-react | 0.542.0 | 1.91.0 | Icon renames are possible; check the build |

Suggested order if you do it later: Vite and plugin-react first, then React 19, then Tailwind 4 last, since it affects all styling.

## Environment gotcha
`backend/venv` is machine-specific. If Python is uninstalled or upgraded you get
`did not find executable at '...python.exe'`. Fix: delete `backend/venv`, then run
`python -m venv venv` and `pip install -r requirements.txt`.
