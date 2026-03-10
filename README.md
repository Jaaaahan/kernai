# Kern – AI Assistant for Zotero

<p align="center">
  <img width="200" height="200" alt="Kern logo" src="addon/content/logo.png" />
</p>

<p align="center">
  <a href="https://www.zotero.org">
    <img src="https://img.shields.io/badge/Zotero-7.x-brightgreen" />
  </a>
  <a href="https://opensource.org/licenses/MIT">
    <img src="https://img.shields.io/badge/License-MIT-blue.svg" />
  </a>
  <a href="https://github.com/your-org/kern/releases">
    <img src="https://img.shields.io/badge/Version-1.5.5-blue" />
  </a>
</p>

Kern is an intelligent research assistant plugin for Zotero.  
It integrates AI-powered chat, advanced search, and data extraction directly into your Zotero workflow so you can:

- Ask questions about your papers in natural language
- Storage chat history so that you can review

---

## Features

- **Collection‑aware chat**  
  Use `@` in the Kern chat box to quickly pick items from the current collection, add them as context, and ask the model to “read” and explain those papers.

- **Conversation memory**  
  Kern keeps the context of your current conversation – selected items and previous questions – so you can easily revisit, refine, and review the same set of papers.

---

## Installation

### From Release (Recommended)

1. Download the latest `.xpi` from  
   `https://github.com/your-org/kern/releases`.
2. In Zotero, open **Tools → Add‑ons**.
3. Click the gear icon (⚙️) → **Install Add‑on From File…**.
4. Select the downloaded `.xpi`.
5. Restart Zotero.

### From Source

```bash
# Clone this repository
git clone https://github.com/Jaaahan/kern.git
cd kern

# Install dependencies
npm install

# Build the plugin
npm run build

# The .xpi file will be generated in the project root
```

You can then install the generated `.xpi` in Zotero as above.

---

## Configuration

After installation, open:

> **Zotero → Settings → Kern**

There you can configure models, API key.

### MCP / Local API

If you want to expose Kern to external LLM clients:

1. Go to **Zotero → Settings → Kern → API**.
2. Enable the local API and MCP server.
3. Configure host/port and any access controls you need.

Consult `mcp-server/README.md` for client‑side configuration examples.

---

## Usage Overview

### Chat with Papers

1. Select one or more items in your Zotero library.
2. Open the **Kern** sidebar tab on the right.
3. Choose which content to include as context (for example, notes or attachments).
4. Type your question, or start from a saved prompt template.

Kern will answer using the context of the selected items, and you can continue the conversation to refine or summarize as needed.

---

## Development

### Prerequisites

- Node.js 18+
- Zotero

### Project Structure (Simplified)

```text
kern/
├── addon/                 # Zotero integration (XUL/XHTML, manifests)
├── src/
│   ├── modules/           # Core feature modules
│   │   ├── chat/          # Chat engine, tools, state
│   │   ├── assistant.ts   # High-level assistant orchestration
│   │   ├── firecrawl.ts   # Firecrawl integration
│   │   ├── ocr.ts         # OCR logic
│   │   ├── openai.ts      # LLM client and adapters
│   │   ├── semanticScholar.ts # Semantic Scholar client
│   │   └── preferenceScript.ts # Preference pane logic
│   ├── utils/             # Shared utilities (theme, prefs, concurrency, etc.)
│   └── hooks.ts           # Zotero lifecycle + UI hooks
├── mcp-server/            # MCP server and local API
└── package.json
```

---

## Contributing

Typical flow:

1. Fork this repository.
2. Create a feature branch: `git checkout -b feature/my-feature`.
3. Commit your changes: `git commit -m "feat: add my-feature"`.
4. Push to your fork: `git push origin feature/my-feature`.
5. Open a Pull Request on GitHub.

---

## License

MIT License – see `LICENSE` for full text.

### Acknowledgments

Kern is  inspired by the excellent [seerai Zotero plugin](https://github.com/dralkh/seerai).  
Huge thanks to the seerai authors and contributors for their foundational work.

