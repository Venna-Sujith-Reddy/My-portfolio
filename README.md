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

A dark, futuristic look that reflects my interest in AI, robotics and machines:

- A neural network drawn on a canvas drifts behind the page, with signals travelling along its links.
- The assistant has a robot head icon, and headings decode out of random characters as they scroll into view.
- A skills ticker, an experience timeline that lights up on scroll, and project cards that tilt toward the pointer.
- Visitors who turn on reduced motion get a still version with no animation.

## Tech

One static `index.html` with plain HTML, CSS and JavaScript, no framework and no build step. Fonts are Chakra Petch, Space Grotesk and JetBrains Mono from Google Fonts. It's hosted on GitHub Pages from the `master` branch.

## Contact

vennasujithreddy4@gmail.com · [LinkedIn](https://linkedin.com/in/vennasujithreddy) · [GitHub](https://github.com/Venna-Sujith-Reddy)
