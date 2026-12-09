"""Refresh closed-year VAHAN history with the published active and archived counts."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import json
from pathlib import Path
import runpy
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlencode
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "data" / "vehicles.json"
BASE = "https://www.analytics.parivahan.gov.in/analytics/publicdashboard/vahandashboard/"
ARCHIVE_FILTERS = {
    "archiveTypeAC": "ACTIVE_COMPLIANT",
    "archiveTypeANC": "ACTIVE_NON_COMPLIANT",
    "archiveTypePA": "PERMANENT_ARCHIVE",
    "archiveTypeTA": "TEMPORARY_ARCHIVE",
    "archiveTypeNA": "NA",
}
GROUPS = {
    "2W": "Two Wheeler", "3W": "Three Wheeler", "4W": "Four Wheeler",
    "GOODS": "Goods Vehicle", "TRAC": "Tractor",
}
BREAKDOWNS = {
    "class": "classdistribution", "category": "categoriesdonutchart",
    "fuel": "fueltypedonutchart", "standard": "emissionTreeMap",
}


def query(endpoint, first, last, **filters):
    parameters = {"fromYear": first, "toYear": last, "timePeriod": 0, **ARCHIVE_FILTERS, **filters}
    result = subprocess.run(
        ["curl", "--fail", "--silent", "--show-error", "--retry", "2", "--max-time", "35",
         BASE + endpoint + "?" + urlencode(parameters)],
        capture_output=True, text=True, check=True,
    )
    return json.loads(result.stdout)


def fetch_reports(directory, first, last):
    scopes = {"national": {}, **{key: {"vehicleCategoryGroup": group} for key, group in GROUPS.items()}}
    totals_endpoint = "durationWiseRegistrationTable"
    jobs = [(f"{scope}-totals", totals_endpoint, first, last, {"calendarType": 1, **filters})
            for scope, filters in scopes.items()]
    jobs += [(f"{key}-{year}", endpoint, year, year, {})
             for year in range(first,last+1) for key, endpoint in BREAKDOWNS.items()]

    quarter_totals = {}
    for scope, filters in scopes.items():
        quarters = query(totals_endpoint, last, last, calendarType=2, **filters)
        reported = {row.get("yearAsString") for row in quarters if row.get("registeredVehicleCount",0)>0}
        if len(quarters)!=4 or reported != {f"{last}-Q{quarter}" for quarter in range(1,5)}:
            raise ValueError(f"{scope}: VAHAN has not published all four quarters for {last}")
        quarter_totals[scope] = sum(row["registeredVehicleCount"] for row in quarters)
        key = "leaders" if scope == "national" else scope
        jobs.extend((f"{key}-{year}", "top5Makerchart", year, year, filters)
                    for year in range(first,last+1))

    def fetch(job):
        name, endpoint, start, end, filters = job
        response = query(endpoint,start,end,**filters)
        (directory / f"{name}.json").write_text(json.dumps(response))

    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(fetch, jobs))
    for scope, quarter_total in quarter_totals.items():
        rows = json.loads((directory / f"{scope}-totals.json").read_text())
        total = next((row["registeredVehicleCount"] for row in rows if row["year"]==last), None)
        if total != quarter_total:
            raise ValueError(f"{scope}: annual and quarterly VAHAN totals differ for {last}")

    def maker_report(item):
        scope, name, filters = item
        rows = query(totals_endpoint, first, last, calendarType=1, vehicleMakers=name.upper(), **filters)
        return scope, {"name": name, "data": rows} if rows else None

    maker_jobs = []
    for scope, filters in scopes.items():
        key = "leaders" if scope == "national" else scope
        names = {name for year in range(first,last+1)
                 for name in json.loads((directory / f"{key}-{year}.json").read_text())["labels"]}
        maker_jobs.extend((key, name, filters) for name in sorted(names))

    makers = {scope: [] for scope, _, _ in maker_jobs}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for scope, report in pool.map(maker_report, maker_jobs):
            if report:
                makers[scope].append(report)
    for scope, reports in makers.items():
        (directory / f"{scope}-makers.json").write_text(json.dumps(reports))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true", help="Rebuild even if the latest complete year is present.")
    args = parser.parse_args()
    end_year = datetime.now(ZoneInfo("Asia/Kolkata")).year - 1
    snapshot = json.loads(SNAPSHOT.read_text())
    current = snapshot.get("annualSegments", {})
    if not args.force and current.get("coverage") == "active-and-archived" and current["years"][-1] >= end_year:
        print(f"VAHAN history already covers the latest complete year, {end_year}.")
        return

    build = runpy.run_path(str(ROOT / "scripts" / "build-data.py"))
    with TemporaryDirectory(prefix="motor-index-vahan-") as temp:
        directory = Path(temp)
        fetch_reports(directory, build["HISTORY_START"], end_year)
        snapshot.update(build["annual_history"](directory, end_year=end_year))
    encoded = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n"
    staged = SNAPSHOT.with_suffix(".json.tmp")
    staged.write_text(encoded)
    staged.replace(SNAPSHOT)
    print(f"Refreshed complete calendar years through {end_year}.")


if __name__ == "__main__":
    main()
