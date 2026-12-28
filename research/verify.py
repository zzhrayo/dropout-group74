"""Check the supplied data, then optionally compare the page or a fresh run."""
import argparse
import csv
import hashlib
import io
import json
from decimal import Decimal
from itertools import product
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
RATES = (0.0, 0.2, 0.5, 0.8)
KEYS = set(product((150, 300, 1200, 3000), RATES, range(5)))
SPLITS = {
    "optdigits.tra": (3823, "e1b683cc211604fe8fd8c4417e6a69f31380e0c61d4af22e93cc21e9257ffedd"),
    "optdigits.tes": (1797, "6ebb3d2fee246a4e99363262ddf8a00a3c41bee6014c373ed9d9216ba7f651b8"),
}


def check(condition, message):
    if not condition:
        raise ValueError(message)


def split_data():
    with ZipFile(ROOT / "digits.zip") as archive:
        for name, (count, checksum) in SPLITS.items():
            raw = archive.read(name)
            check(hashlib.sha256(raw).hexdigest() == checksum, f"Changed data in {name}")
            rows = [list(map(int, row)) for row in csv.reader(io.StringIO(raw.decode("ascii")))]
            check(len(rows) == count and all(len(r) == 65 for r in rows), f"Bad shape in {name}")
            if name.endswith(".tes"):
                test = rows
    return test


def scores(path, rate_field):
    with path.open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    indexed = {(int(r["images"]), float(r[rate_field]), int(r["seed"])): r for r in rows}
    check(len(rows) == 80 and indexed.keys() == KEYS, f"Missing or duplicate runs in {path.name}")
    return indexed


def read_array(folder, filename):
    # Parse the JSON after the assignment without executing any JavaScript.
    data = (folder / filename).read_text(encoding="utf-8")
    return json.loads(data.split("=", 1)[1].strip().rstrip(";"))


def check_tables():
    original = scores(ROOT / "original_80_runs.csv", "p")
    paired = scores(ROOT / "budget_comparison.csv", "drop_rate")
    for key, row in paired.items():
        n, _, seed = key
        ref = paired[n, 0.0, seed]
        first = original[key]
        check(int(first["epochs"]) == int(row["epochs_at_1000_updates"]) == 30000 // n,
              f"Epoch mismatch for {key}")
        check(int(row["updates_at_100_epochs"]) == n * 100 // 30, f"Update mismatch for {key}")
        for metric in ("train_pct", "test_pct"):
            a = Decimal(row[metric + "_at_1000_updates"])
            b = Decimal(row[metric + "_at_100_epochs"])
            check(0 <= a <= 100 and 0 <= b <= 100, f"Out-of-range accuracy for {key}")
            check(Decimal(first[metric]) == a, f"Original score differs for {key}")
            if n == 300:
                check(a == b, f"Coincident checkpoints disagree for {key}")
        for suffix in ("_at_1000_updates", "_at_100_epochs"):
            gain = Decimal(row["test_pct" + suffix]) - Decimal(ref["test_pct" + suffix])
            check(gain == Decimal(row["gain_pp" + suffix]), f"Gain mismatch for {key} {suffix}")
    return paired


def check_exports(folder, paired, test):
    fresh = folder / "budget_comparison.csv"
    if fresh.exists():
        check(scores(fresh, "drop_rate") == paired, "The new paired CSV differs from the reference")
    sizes = read_array(folder, "sizes.js")
    epochs = read_array(folder, "fixed_epochs.js")
    curves = read_array(folder, "results.js")
    gallery = read_array(folder, "gallery.js")
    check(len(gallery) == len(test), "Gallery size mismatch")
    correct = [0] * 20
    for i, ((label, pixels, predictions), row) in enumerate(zip(gallery, test)):
        check([int(x, 17) for x in pixels] + [label] == row, f"Test image {i+1} differs")
        check(len(predictions) == 20 and predictions.isdigit(), f"Missing predictions at {i+1}")
        for j, digit in enumerate(predictions):
            correct[j] += int(digit) == label
    for key, row in paired.items():
        n, p, seed = key
        idx = RATES.index(p)
        for array, suffix in ((sizes, "_at_1000_updates"), (epochs, "_at_100_epochs")):
            expected = [float(row[field + suffix]) for field in ("train_pct", "test_pct")]
            check(array[str(n)][idx][seed] == expected, f"Export mismatch for {key} {suffix}")
        if n == 300:
            curve = curves[idx][seed]
            check(len(curve) == 10 and curve[-1] == sizes["300"][idx][seed],
                  f"Learning curve endpoint mismatch for {key}")
            accuracy = round(100 * correct[5 * idx + seed] / len(test), 3)
            check(accuracy == curve[-1][1], f"Prediction accuracy mismatch for {key}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exports", nargs="?", type=Path, help="Folder with the four JS exports")
    args = parser.parse_args()
    test = split_data()
    paired = check_tables()
    print("Passed: both input splits, 80 unique configurations, both budgets and paired gains.")
    if args.exports:
        check_exports(args.exports, paired, test)
        print("Passed: both JS score tables, 1,797 test images, 35,940 predictions and 20 endpoints.")
