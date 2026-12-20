# Upload the project to a public GitHub repository

1. **Create the repository** at <https://github.com/new>
   * Name: e.g. `task-manager-app`
   * Visibility: **Public**
   * Do **not** add a README, .gitignore or licence (the project already has them).
2. **Check no secrets are included.** From the project root:
   ```bash
   git status --ignored      # backend/.env must be listed as ignored (if it exists)
   ```
3. **Initialise and push** (replace `<your-username>`):
   ```bash
   cd task-manager
   git init
   git add .
   git status                # confirm there is no .env and no node_modules
   git commit -m "Initial commit: full-stack task manager"
   git branch -M main
   git remote add origin https://github.com/<your-username>/task-manager-app.git
   git push -u origin main
   ```
   When asked for a password, use a **Personal Access Token** (GitHub → Settings → Developer settings → Tokens), or sign in via GitHub CLI (`gh auth login`).
4. **Confirm it is public:** open the repository URL in a private/incognito window. If you can see the code without logging in, it is public. (Settings → General → Danger Zone → *Change visibility* if not.)
5. **Add the link** to your report's cover/introduction and to the top of `README.md`, then commit and push again.
6. Optional: add `docs/screenshots` images to the README, and add GitHub topics (`react`, `express`, `mongodb`, `jwt`).
