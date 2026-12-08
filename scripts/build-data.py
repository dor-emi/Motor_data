"""Build the dashboard snapshot from the upstream India Vehicle Stats country export."""
import collections
import json
from pathlib import Path
import sys

SOURCE = "https://india-vehicle-stats.pages.dev/data/country.json"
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
        "label": "Vehicle registrations", "noun": "registrations", "source": "VAHAN snapshot",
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
    return {"label": "Makers by segment", "noun": "registrations", "source": "vahan.ms snapshot",
            "calendar": True, "years": years, "byGroup": result, "segmentTotals": totals, "dimensions": {}}


def production():
    # SIAM Annual Report 2022–23, p. 18, supplies the first two years.
    # SIAM Annual Report 2024–25, p. 11, publishes the latest five in thousands.
    segments = {
        "Passenger vehicles": [4028, 3425, 3062, 3651, 4587, 4902, 5061],
        "Commercial vehicles": [1112, 757, 625, 806, 1036, 1068, 1033],
        "Three-wheelers": [1269, 1133, 615, 759, 856, 996, 1050],
        "Two-wheelers": [24500, 21033, 18350, 17821, 19459, 21469, 23884],
    }
    groups = [{"name": name, "values": [value * 1000 for value in values]}
              for name, values in segments.items()]
    return {
        "label": "Vehicle production", "noun": "production units", "source": "SIAM Annual Report",
        "years": [2019, 2020, 2021, 2022, 2023, 2024, 2025],
        "dimensions": {"group": groups, "category": groups},
    }


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        raise SystemExit(f"Download {SOURCE} and pass its local file path, optionally followed by a directory of annual vahan.ms segment responses.")
    country = json.loads(Path(sys.argv[1]).read_text())
    data = {"registrations": registrations(country), "production": production()}
    if len(sys.argv) == 3:
        data["segments"] = maker_segments(Path(sys.argv[2]))
    target = Path(__file__).resolve().parents[1] / "data" / "vehicles.json"
    target.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
