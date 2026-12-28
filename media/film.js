window.DROPOUT_FILM = {
  "duration": 135,
  "chapters": [
    {
      "start": 0,
      "title": "Dropout in action",
      "text": "Can switching off neurons help a network learn? During training, dropout randomly silences hidden units. We trained on 300 handwritten digits. With dropout, test accuracy rose by 0.77 percentage points. Would that advantage hold with ten times as much data?"
    },
    {
      "start": 22.65,
      "title": "Scaling a hidden unit",
      "text": "First, look at one hidden unit with an activation of two. With 80% dropout, it survives once in five tries, on average. When it survives, we scale two up to ten. The mean stays at two. At test time, we use every unit."
    },
    {
      "start": 41.64,
      "title": "Experiment design",
      "text": "We revisited a question from the original paper using handwritten digits. How does the size of the training set affect dropout? We tested four training sizes and four dropout rates, each with five random seeds. Within each seed, we matched the images, starting weights, and batch order."
    },
    {
      "start": 61.42,
      "title": "Five paired runs",
      "text": "On 300 images, 80% dropout beat the baseline in all five runs."
    },
    {
      "start": 67.35,
      "title": "Two predictions",
      "text": "Look at two predictions from the first run. The baseline mistook this nine for a two. Dropout fixed it. But here, a seven became a nine. In total, dropout corrected 30 mistakes and introduced 17 new ones."
    },
    {
      "start": 84.73,
      "title": "Fixed updates",
      "text": "Now increase the training set to 3,000 images. A thousand updates now cover just ten passes through the data. With 80% dropout, accuracy trailed the baseline by 0.60 percentage points."
    },
    {
      "start": 100.02,
      "title": "Fixed epochs",
      "text": "So we followed the same runs to 100 epochs. That took 10,000 updates on the largest training set. The deficit shrank to 0.13 percentage points. At that same checkpoint, 50% dropout beat the baseline by 0.65 percentage points."
    },
    {
      "start": 121.04,
      "title": "What changed?",
      "text": "So, can switching off neurons help? On this task, yes. How much it helps depends on the training set, the number of updates, and the dropout rate."
    }
  ]
};
