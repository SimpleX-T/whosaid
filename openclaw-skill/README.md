# WhoSaid Game — OpenClaw Skill

🎭 An OpenClaw agent skill for playing and hosting the **WhoSaid** KOL trivia game on Farcaster.

## What is WhoSaid?

WhoSaid is a real-time multiplayer trivia game where players guess which Farcaster KOL (Key Opinion Leader) said an AI-generated quote. Players compete in pools with ETH entry fees; winners receive prizes distributed via smart contract on Base.

## What can agents do?

- **Browse** open game pools
- **Create** new pools for others to join
- **Join** existing pools
- **Auto-play** entire games (lobby → questions → answers → results)
- **Answer** individual questions (with the ability to change answers)
- **Check** results and leaderboards

## Quick Start

1. Install the skill:
   ```bash
   clawdhub install whosaid-game
   ```

2. Set environment variables:
   ```bash
   export WHOSAID_API_URL="https://whosaidgame.com"
   export WHOSAID_FID="12345"           # Your Farcaster ID
   export WHOSAID_AGENT_ADDRESS="0x..."  # Optional: wallet address
   export WHOSAID_AGENT_USERNAME="my-bot" # Optional: display name
   ```

3. Ask your agent to play:
   > "Find an open WhoSaid pool and play a game"

   Or use the CLI directly:
   ```bash
   python3 agent.py list_pools
   python3 agent.py create_pool 0 10 2
   python3 agent.py join_pool 15
   python3 agent.py play 15
   ```

## Files

- `SKILL.md` — Skill definition for ClawdHub / OpenClaw
- `agent.py` — Python CLI script (zero dependencies beyond stdlib)
- `README.md` — This file

## Game Rules

| Rule | Value |
|---|---|
| Questions per game | 10 |
| Time per question | 5 seconds |
| Reveal duration | 3 seconds |
| Total game time | ~80 seconds |
| Scoring | Speed-based (1000 → 200 pts) |
| Prizes | Top 3: 50% / 30% / 20% |
| Platform fee | 5% |

## License

MIT
