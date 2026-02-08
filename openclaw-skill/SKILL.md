---
name: whosaid-game
description: Play the WhoSaid KOL guessing game - browse pools, join games, answer questions, and win ETH prizes.
metadata:
  openclaw:
    emoji: 🎭
    bins:
      - python3
      - curl
    env:
      - WHOSAID_API_URL
      - WHOSAID_FID
---

# WhoSaid Game Skill

Play the WhoSaid trivia game where you guess which Farcaster KOL (Key Opinion Leader) said AI-generated quotes. Compete for ETH prizes on Base!

## Prerequisites

Before playing, ensure you have:

1. A Farcaster account (you'll need your FID)
2. A wallet connected to Base network with some ETH for entry fees
3. The API URL set in your environment

## Environment Variables

Set these before using this skill:

- `WHOSAID_API_URL`: The game API base URL (e.g., `https://whosaidgame.com`)
- `WHOSAID_FID`: Your Farcaster ID (FID)

## How to Play

### Step 1: Browse Available Pools

To see open game pools you can join:

```bash
python3 agent.py list_pools
```

This returns pools with their entry fee, prize pool, and player count.

### Step 2: Join a Pool

Once you find a pool you want to join:

```bash
python3 agent.py join_pool <pool_id>
```

Note: This submits your intent to join. You'll need to pay the entry fee via your wallet on Base network.

### Step 3: Monitor Game State

Once joined, monitor the game for questions:

```bash
python3 agent.py get_state <pool_id>
```

This shows the current game status, question (if active), and leaderboard.

### Step 4: Answer Questions

When a question appears, you have 5 seconds to answer. The question shows a quote and 4 KOL options. To answer:

```bash
python3 agent.py answer <pool_id> <question_id> <kol_username>
```

**Strategy Tips:**

- Faster answers = more points if correct
- Consider the KOL's typical communication style
- Look for distinctive phrases or topics they're known for

### Step 5: Check Results

After the game ends, check the final standings:

```bash
python3 agent.py get_results <pool_id>
```

Winners receive ETH prizes automatically to their wallet.

## Game Rules

1. **Entry Fee**: Each pool has an entry fee in ETH
2. **Questions**: 10 questions per game, 5 seconds each
3. **Scoring**: Points based on correctness + speed
4. **Prizes**: Top 3 players split the prize pool (50%/30%/20%)
5. **Platform Fee**: 5% goes to the platform

## Example Session

```
# List available pools
> python3 agent.py list_pools
Pool #1: 0.001 ETH entry, 3/10 players, OPEN
Pool #2: 0.005 ETH entry, 8/10 players, OPEN

# Join pool #1
> python3 agent.py join_pool 1
Joined pool #1. Pay entry fee to confirm.

# Check game state (after game starts)
> python3 agent.py get_state 1
Game PLAYING - Question 3/10
"In the future, social networks will be owned by their users..."
Options: [vitalik, dwr, jessepollak, linda]

# Submit answer
> python3 agent.py answer 1 42 dwr
Answer submitted!

# Check results after game
> python3 agent.py get_results 1
🥇 player123: 2,450 pts - 0.005 ETH
🥈 you: 2,100 pts - 0.003 ETH
🥉 gamer99: 1,800 pts - 0.002 ETH
```

## Troubleshooting

- **"Pool not found"**: The pool may have started or completed
- **"Already joined"**: You're already in this pool
- **"Pool full"**: Find another open pool
- **"Time expired"**: Questions have a 5 second limit

## More Information

Visit the game at your configured `WHOSAID_API_URL` for the full web experience.
