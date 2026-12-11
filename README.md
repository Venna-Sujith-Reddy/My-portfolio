# Sujith Reddy Venna | Portfolio

Live site: https://venna-sujith-reddy.github.io/My-portfolio/

Personal portfolio of an ML engineer, software engineer and data scientist, with an in-browser Ask my AI assistant. Live on GitHub Pages.

## What's on the site

- **Results:** the headline numbers from my research and public repositories, such as 45% fewer expensive simulation runs from my active learning loop.
- **Experience:** research at George Mason University, the Mason Capital software internship, and two years at Looma AI.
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

The site reads like a small book instead of one long scroll. Each section is its own page, and you turn them with the arrow keys, the buttons at the bottom, a swipe on a phone or a flick of the mouse wheel.

The look borrows from traditional Japanese art, kept quiet so the work stays in front:

- Washi paper colours, sumi ink text, a red hanko seal for my initials and a vermilion accent. Headings are set in Shippori Mincho and body text in Zen Kaku Gothic New.
- An ink landscape behind the pages (Mount Fuji, mist, a pagoda, pines and cherry trees, with a seigaiha wave band) that pans slowly as you turn the pages. It's an SVG I generated, so there's no outside artwork.
- A few cherry blossom petals fall across the screen, and each page carries a vertical kanji label (序, 成果, 経歴, 作品, 技術, 学歴, 連絡).
- Every project has its own chart or diagram drawn from that project's results, such as the runs saved by active learning, the nDCG gain of the ranker or the robot's path over the wall. Diagrams that show structure rather than measurements are labelled as schematics.
- The Ask my AI panel is styled like a hanging scroll with a 問 seal.
- Without JavaScript the pages show as one plain document, and visitors who turn on reduced motion get a still version with no animation.

## Tech

Plain HTML, CSS and JavaScript with no framework and no build step, hosted on GitHub Pages from the `master` branch.

- `index.html`: the page markup.
- `assets/style.css`: layout, the page turning and the theme.
- `assets/data.js`: projects, skills and the assistant's knowledge base.
- `assets/viz.js`: the project charts, drawn as inline SVG.
- `assets/app.js`: page turning, the project and experience lists, the petals and the assistant.
- `assets/scene.svg`: the landscape.

Fonts are Shippori Mincho, Zen Kaku Gothic New and JetBrains Mono from Google Fonts.

## Contact

vennasujithreddy4@gmail.com · [LinkedIn](https://linkedin.com/in/vennasujithreddy) · [GitHub](https://github.com/Venna-Sujith-Reddy)
