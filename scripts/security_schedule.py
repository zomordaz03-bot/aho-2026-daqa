"""Fixed three-day UTC cadence; */3 resets at month boundaries."""
import argparse
from datetime import date

ANCHOR = date(2026, 11, 30)


def is_due(today: date) -> bool:
    days = (today - ANCHOR).days
    return days >= 0 and days % 3 == 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--date", required=True)
    args = parser.parse_args()
    print("true" if is_due(date.fromisoformat(args.date)) else "false")