# PointEdit project page

[Project page](https://wyhlovecpp.github.io/PointEdit-Project-Page/) · [arXiv:2612.35856](https://arxiv.org/abs/2612.35856) · [PDF](https://arxiv.org/pdf/2612.35856)

This is a standalone static site. Publish the contents of the assembled site at the root of a separate repository, with `index.html` and `assets/` side by side. No build step is required. Serve the assembled directory with `python3 -m http.server 8765 --bind 127.0.0.1` and visit [the preview](http://127.0.0.1:8765/).

The five covers replay recorded edits. Drag either handle on a two-point example to move both guides. Tap the stone bridge to remove it and its reflection. Click a cover title to open both original files. The page uses 213 distinct edits from `assets/preview_cases.js`. Append `#examples`, `#insert` or `#remove` to open an example group directly. Link to an individual example with its tab name, as in `#examples/front-door` or `#insert/corgi`. Link to the fourth cover with `#cover/4`. Transform has 16 examples of motion, rotation, scaling and articulation. Insert has 12 examples and Remove has 16. The gallery contains 160 additional edits. Open `#gallery/public` for the 68 public benchmark examples or `#gallery/pointedit` for the 92 PointEdit-Real examples. The examples include selected reruns and new edits on real photographs. For readability the page draws a subset of the input points. The giraffe edit also uses stationary points on the neighboring animals and the body and leg of the giraffe on the right. Open the dimensions in a comparison to see each original file without overlays. The six visual comparisons and both result tables include Nano Banana 3, evaluated on the same 879 edits.

## Media and links

- Put the case images in `assets/preview_cases/<id>/` and the affiliation marks in `assets/marks/`. These files are in the site media bundle.
- Keep the 66-second film in `assets/media/film.mp4` with `film.vtt` and `poster.jpg` alongside it.
- DM Sans is served locally under the [SIL Open Font License](assets/fonts/OFL.txt).
- Set the public GitHub repository and release URLs for code, model and dataset in `release-links.js` as they become available. Empty entries stay inactive.
