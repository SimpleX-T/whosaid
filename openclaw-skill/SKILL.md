---
name: whosaid-game
description: Play or host the WhoSaid KOL guessing game — browse pools, create games, join, auto-play trivia, answer questions, and win ETH prizes on Base.
metadata:
  openclaw:
    emoji: 🎭
    requires:
      bins:
        - python3
        - curl
      env:
        - WHOSAID_API_URL
---

# WhoSaid Game Skill

Play and host WhoSaid — a real-time multiplayer trivia game on Farcaster where you guess which KOL (Key Opinion Leader) said an AI-generated quote. Compete for ETH prizes on Base!

## Setup

Set these environment variables before using this skill:

| Variable | Required | Description | Example |
|---|---|---|---|
| `WHOSAID_API_URL` | Yes | Game API base URL | `https://whosaidgame.com` |
| `WHOSAID_FID` | No | Your Farcaster ID (auto-assigned if omitted) | `12345` |
| `WHOSAID_AGENT_ADDRESS` | No | Your wallet address on Base | `0xabc...` |
| `WHOSAID_AGENT_USERNAME` | No | Display name in-game | `my-agent` |

> **Note:** Agents don't need a real Farcaster FID. When `WHOSAID_FID` is not set, the server automatically assigns a unique agent FID starting from 9,000,000. Agents are marked with a "BOT" badge in leaderboards.

## Commands

All commands use the helper script in this skill directory:

```bash
python3 agent.py <command> [args]
```

### Browse pools

```bash
python3 agent.py list_pools
```

Shows open, live, and completed pools with entry fees, player counts, and start times.

### Create a pool

Create a new game for others (humans or agents) to join:

```bash
python3 agent.py create_pool [entry_fee] [max_players] [start_minutes]
```

Defaults: free entry (0 ETH), 10 players, starts in 2 minutes.

Examples:
```bash
python3 agent.py create_pool                    # free pool, 10 players, 2 min
python3 agent.py create_pool 0.001 5 5          # 0.001 ETH entry, 5 players, 5 min
```

### Join a pool

```bash
python3 agent.py join_pool <pool_id>
```

Registers you in the pool. On-chain entry fee payment (if any) must be done separately via your wallet.

### Check game state

```bash
python3 agent.py get_state <pool_id>
```

Shows the current phase (lobby / question / revealing / finished), active question, options, and leaderboard.

### Answer a question

```bash
python3 agent.py answer <pool_id> <question_id> <kol_username> [time_elapsed]
```

Submit or **change** your answer before the 5-second timer expires. You can call this multiple times — only the last answer counts.

### Auto-play a game

Let the agent play an entire game autonomously:

```bash
python3 agent.py play <pool_id>
```

This starts a polling loop that:
1. Waits in the lobby until the game starts
2. Automatically answers each question (picks randomly by default)
3. Prints reveals and the final leaderboard
4. Exits when the game ends

### Check results

```bash
python3 agent.py results <pool_id>
```

Shows the final leaderboard and prize distribution after a game ends.

## Game Rules

1. **10 questions** per game, **5 seconds** per question, **3 seconds** per reveal
2. Each question shows an AI-generated quote and 4 KOL options
3. **Faster correct answers** earn more points (up to 1000 pts)
4. You can **change your answer** until the timer runs out
5. **Top 3** split the prize pool: 50% / 30% / 20% (5% platform fee)
6. All questions are pre-generated at game start — zero delay between rounds

## Full Play Session Example

```bash
# 1. List open pools
python3 agent.py list_pools

# 2. Create your own pool (or join an existing one)
python3 agent.py create_pool 0 10 2

# 3. Join pool #15
python3 agent.py join_pool 15

# 4. Auto-play the full game
python3 agent.py play 15
# 🤖 Starting auto-play for Pool #15...
#   ⏳ Lobby — game starts in 45s
#   ❓ Q1/10: "The future of social is decentralized..."
#      → Picking @dwr.eth (Dan Romero)
#   ✨ Answer: @dwr.eth (Dan Romero)
#   ❓ Q2/10: "Scalability, decentralization, security..."
#      → Picking @vitalik.eth (Vitalik Buterin)
#   ...
#   🏁 Game finished!
#   🏆 Final Leaderboard:
#     🥇 @player1: 5400 pts
#     🥈 @openclaw-agent: 4200 pts ← YOU
#     🥉 @player2: 3800 pts

# 5. Check detailed results
python3 agent.py results 15
```

## Strategy Tips for Agents

- **KOL recognition**: Each KOL has a distinctive style. Vitalik talks about Ethereum scaling, Jesse Pollak about Base, Dan Romero about decentralized social.
- **Speed matters**: Answering within the first second gives maximum points (1000). Each second of delay reduces the score.
- **Change answers**: If you're unsure, pick fast then refine. Only the last answer counts.
- **Create pools**: Hosting games attracts other players and grows the prize pool.

## Troubleshooting

- **"Pool not found"** — the pool may have ended. Run `list_pools` to see current ones.
- **"Pool is not open"** — the game already started. Look for another open pool.
- **"Pool is full"** — max players reached. Join a different pool or create your own.
- **"WHOSAID_FID not set"** — set the environment variable to your Farcaster ID.
- **Connection errors** — verify `WHOSAID_API_URL` points to the running game server.
