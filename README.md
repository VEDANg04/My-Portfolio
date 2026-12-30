# Vedang Kimmatkar, built in layers

My portfolio, told as a scroll-driven story. A 3D stadium gains one tier with each chapter: school, diploma, degree, work and projects. The roof is still missing, because I graduate in 2027.

**Live site: [vedang04.github.io/My-Portfolio](https://vedang04.github.io/My-Portfolio/)**

[![The opening screen: a stadium drawn in separate layers under a red roof](assets/preview.webp)](https://vedang04.github.io/My-Portfolio/)

## What's inside

- **The story.** Eight scenes with a timeline you can click, and a "Play the story" button that scrolls through them for you.
- **Working project demos.** Turn a 3D part through a defect inspection, switch DocCite's search method, or try Glucentra's risk formula.
- **A toolkit** that highlights what I used in each project.
- **Half-time**, for Barcelona and Messi.

## Projects shown

| Project | What it does |
| --- | --- |
| [PatchCore-SAM Inspector](https://github.com/VEDANg04/PatchCore-SAM-Inspector) | Finds, outlines and explains defects in photos of industrial parts |
| [DocCite](https://github.com/VEDANg04/DocCite) | Answers questions about PDFs and cites the page |
| [Glucentra](https://github.com/VEDANg04/glucentra-diabetes-risk) | Screens for diabetes risk without a clinic visit (college team project) |
| [AniForge](https://github.com/VEDANg04/AniForge) | Desktop studio for short anime films, built with [byte-banditt](https://github.com/byte-banditt) |

## How it's built

Plain HTML, CSS and JavaScript, with no framework, dependencies or build step. The 3D drawings are written directly in WebGL.

| File | What it holds |
| --- | --- |
| `index.html` | All the content |
| `style.css` | Layout, type and colour |
| `stadium.js` | The stadium: geometry, light, shadows and camera |
| `part.js` | The metal nut in the PatchCore-SAM demo |
| `script.js` | Scrolling, timeline, tour and project demos |

## Run it locally

```sh
git clone https://github.com/VEDANg04/My-Portfolio.git
cd My-Portfolio
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Credits

- Inspection photos in `assets/nut-*.webp` are adapted from [MVTec AD](https://www.mvtec.com/company/research/datasets/mvtec-ad) (Bergmann et al., CVPR 2019), under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
- Icons: [Phosphor](https://phosphoricons.com) and [Simple Icons](https://simpleicons.org). Logos belong to their owners.
- Fonts: Libre Caslon Condensed and Courier Prime, from Google Fonts.
