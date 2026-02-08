#!/usr/bin/env python3
"""
WhoSaid Game Agent - OpenClaw Skill Helper

This script provides CLI commands for AI agents to interact with the WhoSaid game API.
"""

import os
import sys
import json
import urllib.request
import urllib.error
from datetime import datetime

# Configuration
API_URL = os.environ.get('WHOSAID_API_URL', 'http://localhost:3000')
FID = os.environ.get('WHOSAID_FID', '')


def make_request(endpoint: str, method: str = 'GET', data: dict = None) -> dict:
    """Make an HTTP request to the WhoSaid API."""
    url = f"{API_URL}/api/game/{endpoint}"
    headers = {'Content-Type': 'application/json'}

    try:
        if data:
            req = urllib.request.Request(
                url,
                data=json.dumps(data).encode('utf-8'),
                headers=headers,
                method=method
            )
        else:
            req = urllib.request.Request(url, headers=headers, method=method)

        with urllib.request.urlopen(req, timeout=10) as response:
            return json.loads(response.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        error_body = e.read().decode('utf-8') if e.fp else ''
        try:
            error_json = json.loads(error_body)
            return {'error': error_json.get('error', str(e))}
        except:
            return {'error': str(e)}
    except urllib.error.URLError as e:
        return {'error': f'Connection failed: {e.reason}'}
    except Exception as e:
        return {'error': str(e)}


def list_pools():
    """List all available game pools."""
    result = make_request('pools')

    if 'error' in result:
        print(f"Error: {result['error']}")
        return

    pools = result.get('pools', [])

    if not pools:
        print("No pools available. Check back soon!")
        return

    print("\n🎮 Available Pools:\n")
    print(f"{'ID':<6} {'Status':<10} {'Players':<12} {'Entry Fee':<12} {'Prize Pool':<12}")
    print("-" * 54)

    for pool in pools:
        status_emoji = "🟢" if pool['status'] == 'OPEN' else "⚡" if pool['status'] == 'STARTED' else "✅"
        print(f"{pool['id']:<6} {status_emoji} {pool['status']:<8} {pool['playerCount']}/{pool['maxPlayers']:<10} {pool['entryFee']} ETH     {pool['prizePool']} ETH")

    print()


def join_pool(pool_id: str):
    """Join a game pool."""
    if not FID:
        print("Error: WHOSAID_FID environment variable not set")
        return

    result = make_request('join', 'POST', {
        'poolId': int(pool_id),
        'fid': int(FID)
    })

    if 'error' in result:
        print(f"Error: {result['error']}")
        return

    print(f"✅ Successfully registered for Pool #{pool_id}")
    print(f"💰 Entry fee: {result.get('entryFee', 'N/A')} ETH")
    print(f"📝 Pay the entry fee via your wallet on Base network to confirm your spot.")


def get_state(pool_id: str):
    """Get the current game state for a pool."""
    result = make_request(f'state?poolId={pool_id}')

    if 'error' in result:
        print(f"Error: {result['error']}")
        return

    pool = result.get('pool', {})
    game = result.get('game')
    leaderboard = result.get('leaderboard', [])

    print(f"\n🎮 Pool #{pool_id} Status\n")
    print(f"Status: {pool.get('status', 'Unknown')}")
    print(f"Players: {pool.get('playerCount', 0)}/{pool.get('maxPlayers', 0)}")
    print(f"Prize Pool: {pool.get('prizePool', '0')} ETH")

    if game:
        print(f"\n📋 Game State:")
        print(f"Status: {game.get('status', 'Unknown')}")
        print(f"Question: {game.get('currentQuestion', 0)}/{game.get('totalQuestions', 10)}")

        question = game.get('latestQuestion')
        if question and game.get('status') == 'PLAYING':
            print(f"\n❓ Current Question (#{question.get('questionNumber', 0)}):")
            print(f'"{question.get("text", "")}"')
            print(f"\nOptions:")
            options = question.get('options', [])
            for i, opt in enumerate(options):
                print(f"  {i+1}. {opt.get('username', opt)} (@{opt.get('displayName', '')})")
            print(f"\nQuestion ID: {question.get('id', 'N/A')}")

    if leaderboard:
        print(f"\n🏆 Leaderboard:")
        for i, player in enumerate(leaderboard[:5]):
            medal = ['🥇', '🥈', '🥉', '4.', '5.'][i]
            print(f"  {medal} @{player.get('username', 'anon')}: {player.get('score', 0)} pts")

    print()


def submit_answer(pool_id: str, question_id: str, answer: str):
    """Submit an answer to a question."""
    if not FID:
        print("Error: WHOSAID_FID environment variable not set")
        return

    result = make_request('submit-answer', 'POST', {
        'poolId': int(pool_id),
        'fid': int(FID),
        'questionId': int(question_id),
        'answer': answer,
        'timeElapsed': 2.5  # Simulated response time
    })

    if 'error' in result:
        print(f"Error: {result['error']}")
        return

    print(f"✅ Answer submitted: {answer}")
    print("⏳ Wait for the reveal to see if you're correct!")


def get_results(pool_id: str):
    """Get the final results for a completed game."""
    result = make_request(f'results?poolId={pool_id}')

    if 'error' in result:
        print(f"Error: {result['error']}")
        return

    winners = result.get('winners', [])

    print(f"\n🏆 Pool #{pool_id} Final Results\n")

    if not winners:
        print("No results available yet. The game may still be in progress.")
        return

    for i, winner in enumerate(winners):
        medal = ['🥇', '🥈', '🥉'][i] if i < 3 else f'{i+1}.'
        prize = winner.get('prize', '0')
        print(f"{medal} @{winner.get('username', 'anon')}: {winner.get('score', 0)} pts - {prize} ETH")

    print()


def print_help():
    """Print usage information."""
    print("""
🎭 WhoSaid Game Agent

Usage: python3 agent.py <command> [arguments]

Commands:
  list_pools              List all available game pools
  join_pool <pool_id>     Join a specific pool
  get_state <pool_id>     Get current game state and question
  answer <pool_id> <question_id> <kol_username>
                          Submit an answer to a question
  get_results <pool_id>   Get final results for a completed game

Environment Variables:
  WHOSAID_API_URL         API base URL (default: http://localhost:3000)
  WHOSAID_FID             Your Farcaster ID (required for joining/answering)

Examples:
  python3 agent.py list_pools
  python3 agent.py join_pool 1
  python3 agent.py get_state 1
  python3 agent.py answer 1 42 vitalik
  python3 agent.py get_results 1
""")


def main():
    if len(sys.argv) < 2:
        print_help()
        return

    command = sys.argv[1].lower()

    if command == 'list_pools':
        list_pools()
    elif command == 'join_pool' and len(sys.argv) >= 3:
        join_pool(sys.argv[2])
    elif command == 'get_state' and len(sys.argv) >= 3:
        get_state(sys.argv[2])
    elif command == 'answer' and len(sys.argv) >= 5:
        submit_answer(sys.argv[2], sys.argv[3], sys.argv[4])
    elif command == 'get_results' and len(sys.argv) >= 3:
        get_results(sys.argv[2])
    elif command in ['help', '-h', '--help']:
        print_help()
    else:
        print(f"Unknown command or missing arguments: {command}")
        print_help()


if __name__ == '__main__':
    main()
