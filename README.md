# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Nouveautés v0.1.1
- Séparation **Mon Profil** (`/app/profile`, identité, logo, lien de partage, guide PWA Android/iPhone) et **Paramètres** (`/app/settings`).
- Graphe d'évolution du trafic boutique + classement visuel des produits les plus consultés dans **Rapports**.
- Chat direct avec l'administration (`/app/support`) et cloche de notifications en temps réel (paliers de vues et annonces admin).
- Partage de boutique et d'articles avec aperçu Open Graph (photo + prix sur WhatsApp).
- Mot de passe oublié avec contact direct Admin via WhatsApp (`wa.me`) ou Email (`mailto:`).
- Normalisation automatique des numéros béninois à 8 ou 10 chiffres et correction de l'upload logo + création produit.
