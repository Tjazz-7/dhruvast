# Dhruvast

Dhruvast is a study hub for people learning computer science, especially beginners who feel lost or buried in resources. You describe a goal, and it lays out a flowchart roadmap you can edit, where each topic comes with free resources to read, watch, or try. A study timer, a log of your hours, and a feed of educational videos and quick facts help you keep going.

![A Dhruvast roadmap for learning databases and SQL, with one step open to show its free resources](docs/screenshot.jpg)

## Try it

Open **https://dhruvast.netlify.app**. There's no account to create.

1. On **Goals**, type something like "I want to learn SQL" and create the roadmap.
2. Click a step to see its resources, and press **Start studying** to time yourself.
3. See your hours in the **Study log**, or browse the **Feed**.

Goals are matched by keyword to eight CS subjects, so check that it picked the right one and choose another if not. If your goal isn't covered, you can build your own roadmap. Everything you save stays in your browser, so it won't follow you to another device.

## Run it from the code

You need [Node.js](https://nodejs.org/) 24.15 or newer. In the project folder:

```bash
npm install
npm run dev
```

Then open the address it prints, usually `http://localhost:5173`. Run the tests with `npm test`.

## Built with

React, TypeScript, and Vite, with [React Flow](https://reactflow.dev/) for the roadmap and Vitest for the tests. It runs entirely in the browser: there's no server or database, and the app doesn't call an AI.

## How it was made

I built Dhruvast by directing [Claude Code](https://claude.com/claude-code): I decided what to build, tried it, and asked for changes, and Claude wrote the code. I checked it with automated tests and by using it myself, and feedback from people who tried it shaped the design.

## License

© 2026 Dhruvast. The code is free to use, change, and share under the [GNU Affero General Public License, version 3](LICENSE) (AGPL-3.0-only). If you share a changed version, or let people use one online, you must offer them its source code under the same license.

To use Dhruvast on other terms, such as in a closed-source product, open an issue on this repository to ask about a commercial license.

Libraries, fonts, videos, and linked resources belong to their owners and keep their own terms, listed on the app's [Credits & notices](https://dhruvast.netlify.app/notices) page.
