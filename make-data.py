import csv
import json

CSV_IN = "Fifa_world_cup_matches.csv"
JSON_OUT = "data.json"

def norm_team(s: str) -> str:
    return (s or "").strip().upper()

def to_number(v):
    if v is None:
        return None
    s = str(v).strip()
    if s == "":
        return None
    try:
        # handle "64" and "64.0"
        n = float(s)
        if n.is_integer():
            return int(n)
        return n
    except ValueError:
        return None

def compute_result(goals_for, goals_against):
    if goals_for is None or goals_against is None:
        return None
    if goals_for > goals_against:
        return "W"
    if goals_for == goals_against:
        return "D"
    return "L"

def main():
    rows = []

    with open(CSV_IN, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        match_id = 0

        for r in reader:
            match_id += 1

            date = (r.get("date") or "").strip()
            hour = (r.get("hour") or "").strip()
            category = (r.get("category") or "").strip()

            team1 = norm_team(r.get("team1"))
            team2 = norm_team(r.get("team2"))

            poss1 = to_number(r.get("possession team1"))
            poss2 = to_number(r.get("possession team2"))

            goals1 = to_number(r.get("number of goals team1"))
            goals2 = to_number(r.get("number of goals team2"))

            shots1 = to_number(r.get("total attempts team1"))
            shots2 = to_number(r.get("total attempts team2"))

            # team1 row
            rows.append({
                "matchId": match_id,
                "date": date,
                "time": hour,
                "stage": category,
                "team": team1,
                "opponent": team2,
                "possession": poss1,
                "shots": shots1,
                "goals": goals1,
                "oppGoals": goals2,
                "result": compute_result(goals1, goals2)
            })

            # team2 row
            rows.append({
                "matchId": match_id,
                "date": date,
                "time": hour,
                "stage": category,
                "team": team2,
                "opponent": team1,
                "possession": poss2,
                "shots": shots2,
                "goals": goals2,
                "oppGoals": goals1,
                "result": compute_result(goals2, goals1)
            })

    with open(JSON_OUT, "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False, indent=2)

    print(f"✅ Wrote {JSON_OUT} with {len(rows)} team-match rows (2 per match).")

if __name__ == "__main__":
    main()
