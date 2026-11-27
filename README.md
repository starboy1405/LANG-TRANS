# LinguaFlow — AI Language Translation Tool

A modern, responsive Language Translation Tool built with Node.js and vanilla HTML/CSS/JavaScript.

## Features

- **Source & Target Language Selection**: 35+ languages with Auto-Detect, quick-select pills, and one-click language swap (`Ctrl+Shift+S`).
- **Multiple Translation APIs**:
  - **Google Translate** (default, no API key required)
  - **MyMemory Translation API** (automatic fallback)
  - **Google Cloud Translation API v2** (optional API key in settings)
  - **Microsoft Translator API v3** (optional API key & region in settings)
- **Usability & UX**:
  - **Copy to Clipboard** with instant visual confirmation
  - **Text-to-Speech (Listen)** for both source and translated text with adjustable speed (`0.8×`, `1.0×`, `1.2×`)
  - **Voice Input (Speech-to-Text)** via browser microphone (when supported)
  - **Auto-translate** as you type (with toggle) and `Ctrl+Enter` shortcut
  - **History & Saved Favorites** drawer persisted in `localStorage`
  - **Light & Dark Theme** toggle

## Running Locally

```bash
npm start
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.
