# Sujith Reddy Venna | Portfolio

Live site: https://venna-sujith-reddy.github.io/My-portfolio/

Personal portfolio of an ML engineer, software engineer and data scientist, with an in-browser Ask my AI assistant. Live on GitHub Pages.

## What's on the site

- **Results:** the headline numbers from my research and public repositories, such as 45% fewer expensive simulation runs from my active learning loop.
- **Experience:** research at George Mason University, the Data Scientist and Robotics Engineer internships there, and two years at Looma AI.
- **Projects:** a 3D bin packing optimizer with a live demo at `/projects/bin-packing/`, a robot pick and place simulation with a video at `/projects/robot-pick-and-place/`, a grasp detection CNN with results at `/projects/grasp-detection/`, active learning for molecular screening, a crash-safe C++17 job queue, a ranking and retrieval system, an ML inference service, an A/B test analysis, GNN vulnerability detection, a Raft key-value store and SciLens. Each card links to its repository.
- **Skills, education and publications:** taken from my current resumes.

## How Ask my AI works

The assistant runs entirely in the visitor's browser. There's no server, no API key and no language model behind it, and nothing typed into it is sent anywhere.

1. I wrote a small knowledge base of about 30 topics, each one built only from facts in my resumes.
2. A question is lowercased, split into words, stripped of filler words and matched with a short synonym list and light stemming.
3. Each topic gets a score weighted by how rare the matching words are (an IDF style score), and the best topic answers if it clears a threshold.
4. Questions about salary, visa status, age, location and other personal details are declined, and anything outside the knowledge base gets an honest "I don't have that" with my email.
5. Answers stream in word by word, show which resume they came from, and suggest follow-up questions.

## Design

The site reads like a small book instead of one long scroll. Each section is its own page, and the whole thing can be driven from the keyboard.

- **Opening:** on the first visit an ink circle (ensō) is brushed in, the name settles, a red seal stamps and the screen parts like a pair of shoji doors. Any key or click skips it, and it only plays once per visit.
- **Home hero:** a live ink field drawn by a WebGL fragment shader (domain warped noise, with level lines that read like a loss landscape) that swirls around the cursor. The name is made of particles sampled from the real heading's letters: they fly in, settle into the type and part around the pointer, then scatter when you leave the page. Role titles decode in, the highlight numbers count up and the buttons lean toward the pointer. Without WebGL or with reduced motion, the plain heading and the still landscape show instead.
- **Page turns:** the next page is revealed from the edge with a thin vermilion line sweeping across, the old one falls back, and each page's blocks rise in one after another. Section headings settle out of a quick scramble of half width katakana.
- **Navigation:** arrow keys, Page Up and Page Down, the numbers 1 to 7, the pager at the bottom, a swipe on a phone or a flick of the mouse wheel.
- **Command menu:** Ctrl+K (⌘K on a Mac) or `/` opens a fuzzy search over every page, every project and a few actions: switch theme, copy my email, ask the assistant, open GitHub or LinkedIn.
- **Theme:** dark sumi and indigo by default, with a light washi theme on the toggle or the T key. The choice is remembered, and where the browser supports view transitions the new theme grows out of the toggle as a circle.
- **Art:** a night landscape behind the pages with Mount Fuji, layered ridges, a torii gate, pines, a breaking wave and seigaiha sea lines. It pans as the pages turn and leans slightly with the mouse. It's an SVG I generated in Python and it takes its colours from the theme, so there's no outside artwork.
- **Projects:** every project has a chart or diagram drawn from its own results that animates when it comes into view, such as the runs saved by active learning, the nDCG gain of the ranker or the robot's path over the wall. Diagrams that show structure rather than measurements are labelled as schematics.
- **Details:** gold crop marks on each page, a pointer spotlight on cards, a vertical kanji label per page (序, 成果, 経歴, 作品, 技術, 学歴, 連絡) and an Ask my AI panel with a 問 seal.
- **Access:** without JavaScript the pages show as one plain document, and visitors who turn on reduced motion get a still version with no opening, no scramble and no parallax.

## Tech

Plain HTML, CSS and JavaScript with no framework and no build step, hosted on GitHub Pages from the `master` branch.

- `index.html`: the page markup, the command menu and the opening.
- `assets/style.css`: both themes, layout, page turns and every chart style.
- `assets/data.js`: projects, skills and the assistant's knowledge base.
- `assets/viz.js`: the project charts, drawn as inline SVG.
- `assets/app.js`: the opening, page turns, keyboard shortcuts, the command menu, theme switching, the project and experience lists and the assistant.
- `assets/scene.svg`: the landscape, loaded inline so CSS can recolour it.

Fonts are Shippori Mincho B1, Zen Kaku Gothic New, JetBrains Mono and Yuji Syuku (only the handful of kanji the site uses) from Google Fonts.

## Contact

vennasujithreddy4@gmail.com · [LinkedIn](https://linkedin.com/in/vennasujithreddy) · [GitHub](https://github.com/Venna-Sujith-Reddy)
