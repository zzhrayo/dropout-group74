"""Export the 100-epoch scores in the same array order as the project's sizes.js."""
import csv
import json
from pathlib import Path


def export(csv_path, js_path):
    data = {n: [[None] * 5 for _ in range(4)] for n in (150, 300, 1200, 3000)}
    with Path(csv_path).open(encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            n = int(row["images"])
            p = (0, 0.2, 0.5, 0.8).index(float(row["drop_rate"]))
            seed = int(row["seed"])
            if seed not in range(5) or data[n][p][seed] is not None:
                raise ValueError("Invalid or repeated seed within a group")
            data[n][p][seed] = [float(row["train_pct_at_100_epochs"]),
                                float(row["test_pct_at_100_epochs"])]
    if any(None in group for size in data.values() for group in size):
        raise ValueError("Missing configurations")
    Path(js_path).write_text("const fixedEpochs=" + json.dumps(data, separators=(",", ":")),
                             encoding="utf-8")


if __name__ == "__main__":
    export("budget_comparison.csv", "fixed_epochs.js")
