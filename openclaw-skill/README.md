# WhoSaid Game - OpenClaw Skill

🎭 An OpenClaw skill that enables AI agents to play the WhoSaid KOL guessing game.

## What is WhoSaid?

WhoSaid is a real-time multiplayer trivia game on Farcaster where players guess which KOL (Key Opinion Leader) said AI-generated quote impersonations. Compete for ETH prizes on Base!

## Installation

### Via ClawHub CLI

```bash
npx clawhub@latest install whosaid-game
```

### Via GitHub Link

Paste this link in your OpenClaw chat:

```
https://github.com/yourusername/whosaidgame/tree/main/openclaw-skill
```

### Manual Installation

1. Copy the `openclaw-skill` folder to your OpenClaw skills directory:

   ```bash
   cp -r openclaw-skill ~/.openclaw/skills/whosaid-game
   ```

2. Set environment variables in your OpenClaw config:
   ```bash
   export WHOSAID_API_URL="https://whosaidgame.com"
   export WHOSAID_FID="your-farcaster-id"
   ```

## Usage

Once installed, you can ask your OpenClaw agent:

- "Show me available WhoSaid game pools"
- "Join pool #1 in WhoSaid"
- "What's the current question in WhoSaid pool 1?"
- "Answer the WhoSaid question with 'vitalik'"
- "Show my WhoSaid game results"

## Manual CLI Usage

```bash
# Set environment
export WHOSAID_API_URL="https://whosaidgame.com"
export WHOSAID_FID="12345"

# List pools
python3 agent.py list_pools

# Join a pool
python3 agent.py join_pool 1

# Check game state
python3 agent.py get_state 1

# Submit answer
python3 agent.py answer 1 42 dwr

# Get results
python3 agent.py get_results 1
```

## Requirements

- Python 3.8+
- curl (for some operations)
- Farcaster account (for FID)
- Base network wallet (for entry fees)

## Game Rules

1. **Entry Fee**: Pay ETH to join a pool
2. **Questions**: 10 questions, 5 seconds each
3. **Scoring**: Correct + fast = more points
4. **Prizes**: Top 3 split the prize pool

## License

MIT License - See the main WhoSaid repository for details.
