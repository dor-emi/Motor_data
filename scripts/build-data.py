"""Build the dashboard snapshot from the upstream India Vehicle Stats country export."""
import collections
import json
from pathlib import Path
import sys

SOURCE = "https://india-vehicle-stats.pages.dev/data/country.json"
# 2015 supplies the first year-on-year comparison.
HISTORY_START = 2015
HISTORY_SEGMENTS = {
    "2W": "Two-wheelers",
    "3W": "Three-wheelers",
    "4W": "Four-wheelers",
    "GOODS": "Goods vehicles",
    "TRAC": "Tractors",
}
METRICS = {
    "category": "Vehicle Category",
    "class": "Vehicle Class",
    "company": "Vehicle Manufacturer",
    "fuel": "Vehicle Fuel",
    "standard": "Vehicle Standard",
}

# Match the reporting entities that have a verified public listing.
LISTED = {
    "HERO MOTOCORP LTD", "TVS MOTOR COMPANY LTD", "BAJAJ AUTO LTD",
    "MARUTI SUZUKI INDIA LTD", "MAHINDRA & MAHINDRA LIMITED",
    "HYUNDAI MOTOR INDIA LTD", "TATA MOTORS LTD",
    "TATA MOTORS PASSENGER VEHICLES LTD", "ASHOK LEYLAND LTD",
    "ATHER ENERGY LTD", "ATUL AUTO LTD", "FORCE MOTORS LIMITED",
    "SML ISUZU LTD", "SWARAJ ENGINES LTD", "EICHER MOTORS LTD",
    "ESCORTS KUBOTA LIMITED",
}
MAKER_NAMES = {
    "HERO MOTOCORP LTD": "Hero MotoCorp Ltd",
    "HONDA MOTORCYCLE AND SCOOTER INDIA (P) LTD": "Honda Motorcycle & Scooter India (P) Ltd",
    "TVS MOTOR COMPANY LTD": "TVS Motor Company Ltd",
    "BAJAJ AUTO LTD": "Bajaj Auto Ltd",
    "MARUTI SUZUKI INDIA LTD": "Maruti Suzuki India Ltd",
    "SUZUKI MOTORCYCLE INDIA PVT LTD": "Suzuki Motorcycle India Pvt Ltd",
    "ROYAL-ENFIELD (UNIT OF EICHER LTD)": "Royal Enfield (Unit of Eicher Ltd)",
    "MAHINDRA & MAHINDRA LIMITED": "Mahindra & Mahindra Limited",
    "INDIA YAMAHA MOTOR PVT LTD": "India Yamaha Motor Pvt Ltd",
    "HYUNDAI MOTOR INDIA LTD": "Hyundai Motor India Ltd",
    "TATA MOTORS PASSENGER VEHICLES LTD": "Tata Motors Passenger Vehicles Ltd",
    "TATA MOTORS LTD": "Tata Motors Ltd",
    "KIA INDIA PRIVATE LIMITED": "Kia India Private Limited",
    "ASHOK LEYLAND LTD": "Ashok Leyland Ltd",
}

GROUPS = {
    "Two-wheelers": {
        "M-Cycle/Scooter", "Moped", "Motorised Cycle (CC > 25cc)",
        "Motor Cycle/Scooter-Used For Hire", "M-Cycle/Scooter-With Side Car",
        "Motor Cycle/Scooter-SideCar(T)", "Motor Cycle/Scooter-With Trailer",
    },
    "Passenger vehicles": {
        "Motor Car", "Motor Cab", "Maxi Cab", "Luxury Cab", "Omni Bus (Private Use)",
    },
    "Three-wheelers": {
        "Three Wheeler (Passenger)", "Three Wheeler (Goods)", "Three Wheeler (Personal)",
        "e-Rickshaw(P)", "e-Rickshaw with Cart (G)",
    },
    "Commercial vehicles": {
        "Goods Carrier", "Bus", "Educational Institution Bus", "Dumper",
        "Articulated Vehicle", "Omni Bus", "Private Service Vehicle",
        "Private Service Vehicle (Individual Use)", "School Bus",
        "Trailer (Commercial)", "Semi-Trailer (Commercial)", "Cash Van", "Tow Truck",
    },
    "Tractors": {"Agricultural Tractor", "Tractor (Commercial)", "Puller Tractor", "Tractor-Trolley(Commercial)"},
    "Construction equipment": {
        "Construction Equipment Vehicle", "Construction Equipment Vehicle (Commercial)",
        "Earth Moving Equipment", "Crane Mounted Vehicle", "Excavator (NT)",
        "Excavator (Commercial)", "Road Roller", "Bulldozer", "Fork Lift",
    },
}
GROUP_FOR_CLASS = {name: group for group, names in GROUPS.items() for name in names}


def registrations(country):
    metrics = country["metrics"]
    months = collections.defaultdict(set)
    for records in metrics[METRICS["class"]].values():
        for record in records:
            if record["count"] > 0:
                months[record["year"]].add(record["month"])
    years = sorted(months)
    offsets = {year: i * 12 for i, year in enumerate(years)}
    dimensions = {}
    for key, metric in METRICS.items():
        rows = []
        for name, records in metrics[metric].items():
            values = [0] * (12 * len(years))
            for record in records:
                if record["year"] in offsets:
                    index = offsets[record["year"]] + record["month"] - 1
                    values[index] += record["count"] or 0
            if not any(values):
                continue
            label = name or "Unspecified"
            if key == "company":
                label = MAKER_NAMES.get(name, label)
            if key == "category":
                label = label.capitalize().replace("(nt)", " (NT)").replace("(t)", " (T)")
            row = {"name": label, "values": values}
            if key == "class":
                row["group"] = GROUP_FOR_CLASS.get(name, "Other vehicles")
            if key == "company" and name in LISTED:
                row["listed"] = True
            rows.append(row)
        dimensions[key] = rows
    by_group = collections.defaultdict(list)
    for row in dimensions["class"]:
        by_group[row["group"]].append(row["values"])
    dimensions["group"] = [{"name": name, "values": list(map(sum, zip(*values)))}
                           for name, values in by_group.items()]
    return {
        "label": "Monthly registrations", "noun": "registrations", "source": "VAHAN RTO snapshot",
        "years": years, "months": [sorted(months[year]) for year in years], "dimensions": dimensions,
    }

def maker_segments(source_dir):
    segments = {"2W": "Two-wheelers", "3W": "Three-wheelers", "CAR": "Passenger cars",
                "CV": "Commercial vehicles", "TRACTOR": "Tractors"}
    listed = {"Hero MotoCorp", "TVS", "Bajaj", "Maruti Suzuki", "Mahindra",
              "Hyundai", "Ashok Leyland", "Escorts Kubota", "Atul Auto", "Ather", "Royal Enfield",
              "Ola Electric", "Force Motors"}
    years = list(range(2020, 2026))
    result = {}
    totals = {}
    for code, segment in segments.items():
        makers = {}
        totals[segment] = {"current": [], "prior": []}
        for index, year in enumerate(years):
            path = source_dir / f"{code}-{year}.json"
            report = json.loads(path.read_text())
            selection = report["selection"]
            assert selection["segment"] == code and selection["year"] == year
            assert report["total"] == sum(row["qty"] for row in report["rows"])
            totals[segment]["current"].append(report["total"])
            totals[segment]["prior"].append(report["total_ly"])
            for row in report["rows"]:
                name = row["oem"]
                maker = makers.setdefault(name, {"name": name, "values": [None] * len(years),
                                                "prior": [None] * len(years)})
                maker["values"][index] = row["qty"]
                maker["prior"][index] = row["qty_ly"]
                if name in listed:
                    maker["listed"] = True
        result[segment] = list(makers.values())
    return {"label": "Detailed makers by segment", "noun": "registrations", "source": "vahan.ms snapshot",
            "calendar": True, "years": years, "byGroup": result, "segmentTotals": totals, "dimensions": {}}


def annual_totals(path, years):
    records = json.loads(path.read_text())
    totals = {row["year"]: row["registeredVehicleCount"] for row in records}
    result = [totals[year] for year in years]
    if not all(isinstance(count, int) and count > 0 for count in result):
        raise ValueError(f"Missing or invalid annual totals in {path}")
    return result


def annual_maker_name(label):
    name = label.strip()
    return MAKER_NAMES.get(name.upper(), name)


def annual_rows(source_dir, prefix, years, totals, *, leaders=False):
    rows = {}
    for index, year in enumerate(years):
        path = source_dir / f"{prefix}-{year}.json"
        report = json.loads(path.read_text())
        counts = report["datasets"][0]["data"] if leaders else report["data"]
        if any(int(count) != count or count < 0 for count in counts):
            raise ValueError(f"Invalid registration counts in {path}")
        if (sum(counts) > totals[index] or
                (prefix == "class" and sum(counts) != totals[index])):
            raise ValueError(f"Registration breakdown does not reconcile with the published total in {path}")
        if leaders and len(counts) != 5:
            raise ValueError(f"Expected five published manufacturers in {path}")

        for label, count in zip(report["labels"], counts, strict=True):
            name = label.strip() or "Unspecified"
            if prefix == "class" and name == "Motorised Cycle (CC  25cc)":
                name = "Motorised Cycle (CC > 25cc)"
            if prefix == "category":
                name = name.capitalize().replace("(nt)", " (NT)").replace("(t)", " (T)")
            if leaders:
                name = annual_maker_name(name)
            row = rows.setdefault(name, {"name": name, "values": [None if leaders else 0] * len(years)})
            row["values"][index] = (row["values"][index] or 0) + int(count)
            if prefix == "class":
                row["group"] = GROUP_FOR_CLASS.get(name, "Other vehicles")
            if leaders and label.upper() in LISTED:
                row["listed"] = True
    maker_file = source_dir / f"{prefix}-makers.json"
    if leaders and maker_file.is_file():
        supplement_annual_makers(rows, maker_file, years, totals)
    return list(rows.values())


def supplement_annual_makers(rows, path, years, totals):
    for maker in json.loads(path.read_text()):
        row = rows.get(annual_maker_name(maker["name"]))
        if row is None:
            continue
        counts = {entry["year"]: entry["registeredVehicleCount"] for entry in maker["data"]}
        values = [counts.get(year) for year in years]
        # Anchor the maker report to the published leaderboard for the same group.
        # A source revision or spelling mismatch must not replace a verified value.
        anchors = [(old, new) for old, new in zip(row["values"], values) if old is not None]
        if not anchors or any(old != new for old, new in anchors):
            continue
        if any(value is not None and (not isinstance(value,int) or not 0 <= value <= total)
               for value,total in zip(values,totals)):
            raise ValueError(f"Invalid maker series for {maker['name']} in {path}")
        row["values"] = values


def annual_history(source_dir, end_year=2025):
    years = list(range(HISTORY_START, end_year + 1))
    totals = annual_totals(source_dir / "national-totals.json", years)
    dimensions = {key: annual_rows(source_dir, key, years, totals) for key in ("class", "category", "fuel", "standard")}
    dimensions["company"] = annual_rows(source_dir, "leaders", years, totals, leaders=True)
    groups = collections.defaultdict(list)
    for row in dimensions["class"]:
        groups[row["group"]].append(row["values"])
    dimensions["group"] = [{"name": name, "values": list(map(sum, zip(*values)))}
                           for name, values in groups.items()]
    common = {
        "noun": "registrations", "source": "MoRTH VAHAN Public Dashboard",
        "calendar": True, "years": years, "displayFromYear": HISTORY_START + 1, "leadersOnly": True,
        "coverage": "active-and-archived",
    }
    annual = {**common, "label": "Annual registrations", "dimensions": dimensions, "marketTotals": totals}
    by_group = {}
    segment_totals = {}
    for code, label in HISTORY_SEGMENTS.items():
        totals = annual_totals(source_dir / f"{code}-totals.json", years)
        by_group[label] = annual_rows(source_dir, code, years, totals, leaders=True)
        segment_totals[label] = {"current": totals, "prior": [None, *totals[:-1]]}
    segmented = {**common, "label": "Annual makers by segment", "dimensions": {},
                 "byGroup": by_group, "segmentTotals": segment_totals}
    return {"annual": annual, "annualSegments": segmented}


def production():
    # MoRTH Road Transport Year Book 2019–20, annexure 1.2, supplies FY 2015–16 to 2017–18.
    # SIAM Annual Reports 2022–23, 2024–25 and 2025–26 supply the subsequent years.
    segments = {
        "Passenger vehicles": [3465, 3802, 4020, 4028, 3425, 3062, 3651, 4587, 4902, 5061, 5539],
        "Commercial vehicles": [787, 810, 895, 1112, 757, 625, 806, 1036, 1068, 1035, 1170],
        "Three-wheelers": [934, 784, 1022, 1269, 1133, 615, 759, 856, 996, 1050, 1301],
        "Two-wheelers": [18830, 19934, 23155, 24500, 21033, 18350, 17821, 19459, 21469, 23884, 26692],
    }
    groups = [{"name": name, "values": [value * 1000 for value in values]}
              for name, values in segments.items()]
    return {
        "label": "Vehicle production", "noun": "production units", "source": "SIAM Annual Report",
        "years": list(range(2016, 2027)), "displayFromYear": 2017,
        "dimensions": {"group": groups, "category": groups},
    }


if __name__ == "__main__":
    target = Path(__file__).resolve().parents[1] / "data" / "vehicles.json"
    if len(sys.argv) == 3 and sys.argv[1] == "--history":
        data = json.loads(target.read_text())
        data.update(annual_history(Path(sys.argv[2])))
        data["production"] = production()
        data["registrations"]["label"] = "Monthly registrations"
        data["registrations"]["source"] = "VAHAN RTO snapshot"
        if "segments" in data:
            data["segments"]["label"] = "Detailed makers by segment"
    elif len(sys.argv) in (2, 3):
        existing = json.loads(target.read_text()) if target.exists() else {}
        country = json.loads(Path(sys.argv[1]).read_text())
        data = {**existing, "registrations": registrations(country), "production": production()}
        if len(sys.argv) == 3:
            data["segments"] = maker_segments(Path(sys.argv[2]))
    else:
        raise SystemExit(f"Download {SOURCE} and pass its local file path, optionally followed by a directory of annual vahan.ms segment responses.")
    target.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n")
