#!/usr/bin/env python3
"""
WhoSaid Game Agent — OpenClaw Skill Helper

This script lets AI agents interact with the WhoSaid KOL trivia game.
Agents can browse pools, create pools, join games, answer questions
autonomously, and check results.

API endpoints used:
  GET  /api/game/pools               — list pools
  POST /api/game/join                — join a pool
  GET  /api/game/state?poolId=ID     — game driver (returns phase + data)
  POST /api/game/submit-answer       — submit or update an answer
  GET  /api/game/results?poolId=ID   — final results
  POST /api/admin/pools              — create a new pool (agent-created)
"""

import os
import sys
import json
import time
import random
import urllib.request
import urllib.error

# ── Configuration ──────────────────────────────────────────────────────
API_URL = os.environ.get("WHOSAID_API_URL", "http://localhost:3000")
FID = os.environ.get("WHOSAID_FID", "")
AGENT_ADDRESS = os.environ.get("WHOSAID_AGENT_ADDRESS", "0x0000000000000000000000000000000000000000")
AGENT_USERNAME = os.environ.get("WHOSAID_AGENT_USERNAME", "openclaw-agent")

POLL_INTERVAL = 2          # seconds between polls during a game
QUESTION_TIME_LIMIT = 5    # must match server constant

# Auto-assigned FID when WHOSAID_FID is not set (populated by join_pool)
_ASSIGNED_FID = None


def get_fid():
    """Return the effective FID: env var > auto-assigned > None."""
    if FID:
        return int(FID)
    if _ASSIGNED_FID:
        return int(_ASSIGNED_FID)
    return None


# ── HTTP helper ────────────────────────────────────────────────────────
def api(endpoint, method="GET", data=None):
    """Make a request to the WhoSaid API and return parsed JSON."""
    url = f"{API_URL}/api/{endpoint}"
    headers = {"Content-Type": "application/json"}

    try:
        body = json.dumps(data).encode() if data else None
        req = urllib.request.Request(url, data=body, headers=headers, method=method)
        with urllib.request.urlopen(req, timeout=15) as res:
            return json.loads(res.read().decode())
    except urllib.error.HTTPError as e:
        raw = e.read().decode() if e.fp else ""
        try:
            return {"error": json.loads(raw).get("error", str(e))}
        except Exception:
            return {"error": raw or str(e)}
    except urllib.error.URLError as e:
        return {"error": f"Connection failed: {e.reason}"}
    except Exception as e:
        return {"error": str(e)}


# ── Commands ───────────────────────────────────────────────────────────

def cmd_list_pools():
    """List all game pools."""
    res = api("game/pools")
    if "error" in res:
        print(f"Error: {res['error']}")
        return

    pools = res.get("pools", [])
    if not pools:
        print("No pools available right now.")
        return

    open_pools = [p for p in pools if p["status"] == "OPEN"]
    live_pools = [p for p in pools if p["status"] == "STARTED"]
    done_pools = [p for p in pools if p["status"] == "COMPLETED"]

    def print_pools(label: str, plist: list):
        if not plist:
            return
        print(f"\n{label}:")
        for p in plist:
            players = f"{p['playerCount']}/{p['maxPlayers']}"
            start = p.get("startTime", "")[:19].replace("T", " ")
            print(f"  Pool #{p['id']:>3}  {p['status']:<10} {players:<8} entry={p['entryFee']} ETH  prize={p['prizePool']} ETH  start={start}")

    print_pools("🟢 Open Pools (joinable)", open_pools)
    print_pools("⚡ Live Pools", live_pools)
    print_pools("✅ Completed Pools", done_pools)
    print()


def cmd_create_pool(entry_fee: str = "0", max_players: str = "10", start_minutes: str = "2"):
    """Create a new pool via the admin API."""
    res = api("admin/pools", "POST", {
        "entryFee": entry_fee,
        "maxPlayers": int(max_players),
        "startMinutes": int(start_minutes),
    })
    if "error" in res:
        print(f"Error: {res['error']}")
        return
    pool = res.get("pool", {})
    print(f"✅ Pool #{pool.get('id')} created!")
    print(f"   Entry fee : {pool.get('entryFee', entry_fee)} ETH")
    print(f"   Max players: {pool.get('maxPlayers', max_players)}")
    print(f"   Starts in  : {start_minutes} minutes")


def cmd_join_pool(pool_id: str):
    """Join a pool as an agent player."""
    data = {
        "poolId": int(pool_id),
        "address": AGENT_ADDRESS,
        "username": AGENT_USERNAME,
        "isAgent": True,
    }
    # FID is optional for agents — server auto-assigns if omitted
    if FID:
        data["fid"] = int(FID)

    res = api("game/join", "POST", data)
    if "error" in res:
        print(f"Error: {res['error']}")
        return
    player = res.get("player", {})
    assigned_fid = player.get("fid", FID or "auto")
    print(f"✅ Joined Pool #{pool_id} as @{AGENT_USERNAME} (FID: {assigned_fid}, agent)")
    # Store the assigned FID for subsequent commands
    if not FID and player.get("fid"):
        global _ASSIGNED_FID
        _ASSIGNED_FID = player["fid"]


def cmd_get_state(pool_id: str):
    """Get the current game state (single poll)."""
    res = api(f"game/state?poolId={pool_id}")
    if "error" in res and not res.get("gamePhase"):
        print(f"Error: {res['error']}")
        return

    pool = res.get("pool", {})
    phase = res.get("gamePhase", "unknown")
    countdown = res.get("countdown")
    question = res.get("question")
    reveal = res.get("reveal")
    leaderboard = res.get("leaderboard", [])

    print(f"\n🎮 Pool #{pool_id}  status={pool.get('status')}  phase={phase}")
    print(f"   Players: {pool.get('playerCount',0)}/{pool.get('maxPlayers',0)}  Prize: {pool.get('prizePool','0')} ETH")

    if countdown and countdown > 0:
        print(f"   ⏱  Starts in {countdown}s")

    if phase == "question" and question:
        remaining = question.get("remainingTime", "?")
        print(f"\n   ❓ Q{question['questionNumber']}/{question['totalQuestions']} ({remaining}s left)")
        print(f'   "{question["text"]}"')
        for i, opt in enumerate(question.get("options", [])):
            print(f"     {i+1}. @{opt['username']} ({opt['displayName']})")
        print(f"   Question ID: {question['id']}")

    if phase == "revealing" and reveal:
        kol = reveal.get("correctKOL", {})
        print(f"\n   ✨ Reveal Q{reveal['questionNumber']}/{reveal['totalQuestions']}")
        print(f"   Correct: @{reveal.get('correctAnswer')} ({kol.get('displayName','')})")

    if leaderboard:
        print(f"\n   🏆 Leaderboard:")
        medals = ["🥇", "🥈", "🥉", "4.", "5."]
        for i, p in enumerate(leaderboard[:5]):
            m = medals[i] if i < len(medals) else f"{i+1}."
            print(f"     {m} @{p.get('username','anon')} — {p.get('score',0)} pts")

    if res.get("error"):
        print(f"\n   ⚠  Server note: {res['error']}")

    print()


def cmd_answer(pool_id: str, question_id: str, kol_username: str, time_elapsed: str = "2.0"):
    """Submit (or change) an answer."""
    fid = get_fid()
    if not fid:
        print("Error: No FID available. Set WHOSAID_FID or join a pool first.")
        return

    res = api("game/submit-answer", "POST", {
        "poolId": int(pool_id),
        "fid": fid,
        "questionId": int(question_id),
        "answer": kol_username,
        "timeElapsed": float(time_elapsed),
    })
    if "error" in res:
        print(f"Error: {res['error']}")
        return
    print(f"✅ Answer submitted: @{kol_username}")


def cmd_results(pool_id: str):
    """Get final results for a finished game."""
    res = api(f"game/results?poolId={pool_id}")
    if "error" in res:
        print(f"Error: {res['error']}")
        return

    winners = res.get("winners", [])
    if not winners:
        print("No results yet — game may still be in progress.")
        return

    print(f"\n🏆 Pool #{pool_id} — Final Results\n")
    for i, w in enumerate(winners):
        medal = ["🥇", "🥈", "🥉"][i] if i < 3 else f"{i+1}."
        print(f"  {medal} @{w.get('username','anon')}: {w.get('score',0)} pts — {w.get('prize','0')} ETH")
    print()


def cmd_play(pool_id: str):
    """
    Autonomous game loop.

    Polls the game state every 2 seconds and:
    - Waits in lobby until game starts
    - Automatically picks an answer for each question
    - Prints reveals and final results

    Strategy: picks a random option (can be improved with KOL knowledge).
    """
    fid = get_fid()
    if not fid:
        print("Error: No FID available. Set WHOSAID_FID or join a pool first.")
        return

    print(f"🤖 Starting auto-play for Pool #{pool_id} (FID: {fid})...")
    answered_questions = set()
    last_phase = ""

    while True:
        res = api(f"game/state?poolId={pool_id}")
        if "error" in res and not res.get("gamePhase"):
            print(f"  ⚠  {res['error']}")
            time.sleep(POLL_INTERVAL)
            continue

        phase = res.get("gamePhase", "lobby")
        pool = res.get("pool", {})

        # Phase transition announcements
        if phase != last_phase:
            if phase == "lobby":
                countdown = res.get("countdown")
                if countdown and countdown > 0:
                    print(f"  ⏳ Lobby — game starts in {countdown}s")
                else:
                    print(f"  ⏳ Lobby — waiting for game to start...")
            elif phase == "finished":
                print(f"\n  🏁 Game finished!")
                break
            last_phase = phase

        # ── QUESTION PHASE ────────────────────────────────
        if phase == "question":
            q = res.get("question")
            if q and q["id"] not in answered_questions:
                options = q.get("options", [])
                if options:
                    pick = random.choice(options)
                    remaining = q.get("remainingTime", QUESTION_TIME_LIMIT)
                    elapsed = max(0.5, QUESTION_TIME_LIMIT - remaining + 0.5)

                    print(f"\n  ❓ Q{q['questionNumber']}/{q['totalQuestions']}: \"{q['text'][:80]}...\"")
                    print(f"     → Picking @{pick['username']} ({pick['displayName']})")

                    api("game/submit-answer", "POST", {
                        "poolId": int(pool_id),
                        "fid": fid,
                        "questionId": q["id"],
                        "answer": pick["username"],
                        "timeElapsed": round(elapsed, 1),
                    })
                    answered_questions.add(q["id"])

        # ── REVEAL PHASE ──────────────────────────────────
        if phase == "revealing":
            reveal = res.get("reveal")
            if reveal:
                kol = reveal.get("correctKOL", {})
                correct = reveal.get("correctAnswer", "")
                print(f"  ✨ Answer: @{correct} ({kol.get('displayName','')})")

        time.sleep(POLL_INTERVAL)

    # Print final results
    leaderboard = res.get("leaderboard", [])
    if leaderboard:
        print(f"\n  🏆 Final Leaderboard:")
        medals = ["🥇", "🥈", "🥉"]
        for i, p in enumerate(leaderboard[:5]):
            m = medals[i] if i < len(medals) else f"  {i+1}."
            me = " ← YOU" if p.get("fid") == fid else ""
            print(f"    {m} @{p.get('username','anon')}: {p.get('score',0)} pts{me}")
    print()


# ── CLI dispatch ───────────────────────────────────────────────────────

COMMANDS = {
    "list_pools": (cmd_list_pools, 0, "List all game pools"),
    "create_pool": (cmd_create_pool, 0, "Create a pool [entry_fee] [max_players] [start_minutes]"),
    "join_pool": (cmd_join_pool, 1, "Join a pool <pool_id>"),
    "get_state": (cmd_get_state, 1, "Get current game state <pool_id>"),
    "answer": (cmd_answer, 3, "Submit answer <pool_id> <question_id> <kol_username> [time_elapsed]"),
    "results": (cmd_results, 1, "Get final results <pool_id>"),
    "play": (cmd_play, 1, "Auto-play a game <pool_id>"),
}


def print_help():
    print("\n🎭 WhoSaid Game Agent — OpenClaw Skill\n")
    print("Usage: python3 agent.py <command> [args...]\n")
    print("Commands:")
    for name, (_, _, desc) in COMMANDS.items():
        print(f"  {name:<16} {desc}")
    print(f"\nEnvironment:")
    print(f"  WHOSAID_API_URL        = {API_URL}")
    print(f"  WHOSAID_FID            = {FID or '(auto-assigned on join)'}")
    print(f"  WHOSAID_AGENT_ADDRESS  = {AGENT_ADDRESS}")
    print(f"  WHOSAID_AGENT_USERNAME = {AGENT_USERNAME}")
    print()


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("help", "-h", "--help"):
        print_help()
        return

    cmd_name = sys.argv[1].lower()
    if cmd_name not in COMMANDS:
        print(f"Unknown command: {cmd_name}")
        print_help()
        return

    fn, min_args, _ = COMMANDS[cmd_name]
    args = sys.argv[2:]
    if len(args) < min_args:
        print(f"Not enough arguments for '{cmd_name}'. Expected at least {min_args}.")
        print_help()
        return

    fn(*args)


if __name__ == "__main__":
    main()
