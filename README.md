# Dropout — Group 74

**[Open the interactive project page](https://zzhrayo.github.io/dropout-group74/)** · [Watch the film](https://zzhrayo.github.io/dropout-group74/#video) · [Explore the results](https://zzhrayo.github.io/dropout-group74/#experiments) · [Reproduce the study](https://zzhrayo.github.io/dropout-group74/#reproduce)

When does dropout improve accuracy on handwritten digits? We revisit Figure 10 of [Srivastava et al. (2014)](https://jmlr.org/papers/v15/srivastava14a.html) with 80 runs on UCI Digits. Compare a fixed number of weight updates with a fixed number of passes through the training data.

[![When does dropout help? Watch the experiment on the project page.](media/poster.jpg)](https://zzhrayo.github.io/dropout-group74/#video)

To explore offline, download and extract the repository, then open **index.html** in a current browser. The film, interactive demonstration, charts, image gallery, confusion matrix and replication kit work offline.

## Watch the experiment

The film runs for 2 minutes and 15 seconds. It uses the scores, learning curves and digit predictions in this folder. The two prediction examples are test images 20 and 28 from seed 0 with 300 training images. At 1:24 the film turns to the training budget. At 1:40 it compares the same runs after 100 epochs. The English narration and original instrumental score were generated with Sound.

Choose **Watch video** to start the film with English narration, music and on-screen English captions. The **Video** navigation link takes you to the player without starting playback. Select a chapter or expand **Read the transcript** and select a timestamp to jump to that part of the experiment.

The MP4 uses H.264 video and AAC audio. For a larger view, use the player’s full-screen control. **Open MP4** opens the local video in its own tab. If your browser cannot play the file, open `media/dropout.mp4` in a media player. When the page is served over HTTP or HTTPS, **Download MP4** saves a copy.

## Explore

1. Change the dropout rate, pause the mask animation or switch to inference. The diagram uses ten hidden units for clarity. The experiment uses 128.
2. Under **Experiments**, compare the same configurations at 1,000 updates and 100 epochs. Choose a rate and select a training size. The 300-image checkpoints coincide.
3. Select **Generalization gap** to compare training and test performance. Move the epoch slider or choose a single seed.
4. Under **Predictions**, compare each model with its paired baseline. Under **Errors**, select a confusion matrix cell and then a digit to inspect its exact prediction.
5. Under **Reproduce**, download the kit. See [the research notes](research/README.md) for data sources, scripts and independent verification.

## Files

- `index.html`, `site.css` and `site.js` provide the page, network sampler and scaling demonstration.
- `video.js` and `video.css` connect the player, chapter controls and transcript. Keep `media/dropout.mp4`, `media/poster.jpg` and `media/film.js` together in the `media/` folder.
- `studies.js` and `studies.css` provide the budget comparison and learning curves.
- `cases.js` and `cases.css` provide the prediction gallery, confusion matrix and per-class analysis.
- `data/` holds the four result exports. The small `offline.js` helper preserves local text downloads when the site is opened as a file.
- `research/` holds the original and follow-up scripts, reference tables, digit splits and replication kit.
- `fonts/` contains DM Sans and Manrope under the included SIL Open Font Licenses.

Keep the directory structure intact when moving the site. The two sets of measurements share 80 training trajectories. Count a paired win only when its test accuracy exceeds that of the corresponding baseline.
