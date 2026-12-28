# Dropout on UCI Digits

Group 74 independently tested how dropout interacts with the amount of training data and the training budget. This small classifier revisits the question in [Figure 10 of Srivastava et al. (2014)](https://jmlr.org/papers/volume15/srivastava14a/srivastava14a.pdf#page=18). The original paper used MNIST and a different network. All accuracies in this kit come from the UCI Digits study.

## Check the results without training

Extract **replication.zip** and leave **digits.zip** compressed. From the extracted folder, run the following command with Python 3.

```sh
python verify.py
```

This standard-library check validates the input files, 80 unique configurations, both training budgets and each paired difference. In the full website folder, run `python verify.py ../data` from `research/` to check the four JavaScript exports, test images, prediction accuracies and learning curve endpoints as well.

## Repeat the experiments

Use an isolated Python environment. The reference run used Python 3.12.16, NumPy 2.2.4 and one BLAS thread. The input data are included. Only dependency installation may need network access. From the extracted folder, create a fresh output directory to keep the reference CSV files intact.

```sh
python -m pip install numpy==2.2.4
mkdir run
cd run
python ../train.py ../digits.zip
python ../compare_budgets.py ../digits.zip
python ../export_epochs.py
python ../verify.py .
```

The first training script writes `sizes.js`, `results.js` and `gallery.js`. The second repeats the same configurations and records both checkpoints in `budget_comparison.csv`. The exporter writes `fixed_epochs.js`. The final check compares the fresh scores against the archived values. Numeric differences across platforms can affect exact matches.

## How to read the files

* **original_80_runs.csv** lists the 1,000-update results from the [original Group 74 project](https://github.com/thsingFU/Dropout-Project-Page). Each row gives training set size, epochs, drop probability, seed, training accuracy and test accuracy.
* **budget_comparison.csv** pairs the 1,000-update and 100-epoch checkpoints from each training trajectory. Each gain is the test accuracy minus the no-dropout score for the same size, budget and seed. Scores use percentages rounded to three decimal places. Gains use percentage points. A win is a strictly positive gain.

| Training images | Epochs at 1,000 updates | Updates at 100 epochs |
| ---: | ---: | ---: |
| 150 | 200 | 500 |
| 300 | 100 | 1,000 |
| 1,200 | 25 | 4,000 |
| 3,000 | 10 | 10,000 |

The two checkpoints coincide at 300 images. The learning curves and prediction gallery use only this size. At 3,000 images, the mean effect of dropping 80% of hidden units changed from −0.60 percentage points at 10 epochs to −0.13 points at 100 epochs.

## Protocol and scope

We divide each 8 × 8 image by 16 and flatten it to 64 inputs. A 128-unit ReLU layer feeds a ten-class softmax classifier. We train with cross-entropy and SGD, a batch size of 30 and a learning rate of 0.1. The hidden layer uses inverted dropout. Here `p` is the drop probability. The paper uses `p` for the probability of keeping a unit.

For each training size, seeds 0–4 select balanced subsets from 3,823 training images. Models at drop rates 0, 0.2, 0.5 and 0.8 share the subset, initial weights and batch order within each seed. A separate generator with seed 100–104 supplies the masks. Training and test accuracies use inference mode.

All runs share 1,797 test images. The five seeds describe variation within this design. Subsets across sizes need not be nested, and checkpoints share training history. These data cannot establish a universally optimal rate. Choosing one for deployment would require validation data.

## Provenance and credits

E. Alpaydin and C. Kaynak, [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49), UCI Machine Learning Repository (1998), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The included archive repackages the original split files from the [training](https://github.com/barisesmer/C4.5/blob/master/data/optdigits/optdigits.tra) and [test](https://github.com/barisesmer/C4.5/blob/master/data/optdigits/optdigits.tes) copies in the barisesmer/C4.5 mirror. File contents are unchanged. The website encodes pixels as base-17 digits for display. The split checksums are in `verify.py`.

Group 74 used Codex for paper review, implementation, visualization and the follow-up budget comparison. Validation included rerunning the original experiment, matching the 80 checkpoint scores and recalculating 20 test accuracies from individual predictions.
