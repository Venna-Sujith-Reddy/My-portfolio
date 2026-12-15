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

The site is built around the molecule I work with. Anthraquinone is an organic molecule studied as a battery cathode: on discharge each of its two oxygens takes up a lithium ion, and on charge it gives them back. It sits behind the pages in 3D, and the pages themselves read like a small book you can drive from the keyboard.

- **The molecule:** a ball and stick model of anthraquinone (C14H8O2) in Three.js, assembled atom by atom when the site opens. Two lithium ions drift in, bind to the oxygens and leave again on a slow charge and discharge loop, while electrolyte molecules (ethylene carbonate) drift around it.
- **Pages as atoms:** every page is an atom of the molecule. Turning a page flies the camera to that atom while messages pass along the bonds toward it, hop by hop, the way a graph neural network gathers what a node's neighbours know. On the home page the glowing atoms carry labels that lead to each page, and the molecule can be dragged around.
- **Fallback:** while the 3D scene loads, and on browsers without WebGL, a still drawing of the same molecule shows instead. Visitors who turn on reduced motion get still frames with no flights or moving ions.
- **Page turns:** the next page is revealed from the edge with a thin teal line sweeping across, the old one falls back, and each page's blocks rise in one after another. Section headings settle out of a quick scramble of SMILES characters, the text notation chemists use for molecules.
- **Navigation:** arrow keys, Page Up and Page Down, the numbers 1 to 7, the pager at the bottom, a swipe on a phone or a flick of the mouse wheel.
- **Command menu:** Ctrl+K (⌘K on a Mac) or `/` opens a fuzzy search over every page, every project and a few actions: switch theme, copy my email, ask the assistant, open GitHub or LinkedIn, or build the molecule again.
- **Theme:** a dark graphite lab by default, with a light theme on the toggle or the T key. The accent colours are the element colours of the model, oxygen red and lithium teal. The choice is remembered, and where the browser supports view transitions the new theme grows out of the toggle as a circle.
- **Projects:** every project has a chart or diagram drawn from its own results that animates when it comes into view, such as the runs saved by active learning, the nDCG gain of the ranker or the robot's path over the wall. Diagrams that show structure rather than measurements are labelled as schematics.
- **Details:** each page wears a tile styled like a periodic table entry (Rs, Ex, Pj, Sk, Ed, Ct), cards have a pointer spotlight, and the contact page draws a benzene ring.
- **Access:** without JavaScript the pages show as one plain document, and the 3D layer is decoration only, so every page and link works without it.

## Tech

Plain HTML, CSS and JavaScript with no framework and no build step, hosted on GitHub Pages from the `master` branch.

- `index.html`: the page markup and the command menu.
- `assets/style.css`: both themes, layout, page turns and every chart style.
- `assets/data.js`: projects, skills and the assistant's knowledge base.
- `assets/viz.js`: the project charts, drawn as inline SVG.
- `assets/app.js`: page turns, keyboard shortcuts, the command menu, theme switching, the project and experience lists and the assistant.
- `assets/mol.js`: the 3D molecule, camera flights and message passing. It uses instanced meshes, so the whole scene is a handful of draw calls, and it pauses when the tab is hidden.
- `assets/vendor/three.module.min.js`: Three.js r170 (MIT licence), kept in the repo so the site has no runtime dependency on a CDN.
- `assets/molecule.svg`: the still drawing of the molecule, made by `tools/molecule_svg.py` from the same geometry.

Fonts are Space Grotesk, Inter and JetBrains Mono from Google Fonts.

## Contact

vennasujithreddy4@gmail.com · [LinkedIn](https://linkedin.com/in/vennasujithreddy) · [GitHub](https://github.com/Venna-Sujith-Reddy)
