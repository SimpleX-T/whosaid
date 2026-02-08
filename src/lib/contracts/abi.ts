// This ABI matches contracts/src/KOLGamePool.sol
// After deploying, regenerate with: cd contracts && ./script/extract-abi.sh

export const KOL_GAME_POOL_ABI = [
  // ── Constructor ──
  {
    type: 'constructor',
    inputs: [{ name: '_agent', type: 'address', internalType: 'address' }],
    stateMutability: 'nonpayable',
  },

  // ── Events ──
  {
    type: 'event',
    name: 'PoolCreated',
    inputs: [
      { name: 'poolId', type: 'uint256', indexed: true, internalType: 'uint256' },
      { name: 'entryFee', type: 'uint256', indexed: false, internalType: 'uint256' },
      { name: 'maxPlayers', type: 'uint256', indexed: false, internalType: 'uint256' },
      { name: 'startTime', type: 'uint256', indexed: false, internalType: 'uint256' },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'PlayerJoined',
    inputs: [
      { name: 'poolId', type: 'uint256', indexed: true, internalType: 'uint256' },
      { name: 'player', type: 'address', indexed: true, internalType: 'address' },
      { name: 'fid', type: 'uint256', indexed: false, internalType: 'uint256' },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'GameStarted',
    inputs: [
      { name: 'poolId', type: 'uint256', indexed: true, internalType: 'uint256' },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'PrizesDistributed',
    inputs: [
      { name: 'poolId', type: 'uint256', indexed: true, internalType: 'uint256' },
      { name: 'winners', type: 'address[]', indexed: false, internalType: 'address[]' },
      { name: 'prizes', type: 'uint256[]', indexed: false, internalType: 'uint256[]' },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'PoolCancelled',
    inputs: [
      { name: 'poolId', type: 'uint256', indexed: true, internalType: 'uint256' },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'RefundClaimed',
    inputs: [
      { name: 'poolId', type: 'uint256', indexed: true, internalType: 'uint256' },
      { name: 'player', type: 'address', indexed: true, internalType: 'address' },
      { name: 'amount', type: 'uint256', indexed: false, internalType: 'uint256' },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'AgentUpdated',
    inputs: [
      { name: 'oldAgent', type: 'address', indexed: true, internalType: 'address' },
      { name: 'newAgent', type: 'address', indexed: true, internalType: 'address' },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'PlatformFeeUpdated',
    inputs: [
      { name: 'oldFee', type: 'uint256', indexed: false, internalType: 'uint256' },
      { name: 'newFee', type: 'uint256', indexed: false, internalType: 'uint256' },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'EmergencyWithdraw',
    inputs: [
      { name: 'to', type: 'address', indexed: true, internalType: 'address' },
      { name: 'amount', type: 'uint256', indexed: false, internalType: 'uint256' },
    ],
    anonymous: false,
  },

  // ── Errors ──
  { type: 'error', name: 'NotAgent', inputs: [] },
  { type: 'error', name: 'NotOwner', inputs: [] },
  { type: 'error', name: 'Paused', inputs: [] },
  { type: 'error', name: 'NotPaused', inputs: [] },
  { type: 'error', name: 'Reentrancy', inputs: [] },
  { type: 'error', name: 'PoolNotOpen', inputs: [] },
  { type: 'error', name: 'PoolNotStarted', inputs: [] },
  { type: 'error', name: 'IncorrectFee', inputs: [] },
  { type: 'error', name: 'PoolFull', inputs: [] },
  { type: 'error', name: 'AlreadyJoined', inputs: [] },
  { type: 'error', name: 'NeedMinPlayers', inputs: [] },
  { type: 'error', name: 'LengthMismatch', inputs: [] },
  { type: 'error', name: 'TooManyWinners', inputs: [] },
  { type: 'error', name: 'TransferFailed', inputs: [] },
  { type: 'error', name: 'NoRefundAvailable', inputs: [] },
  { type: 'error', name: 'TooEarlyForEmergency', inputs: [] },
  { type: 'error', name: 'PoolNotCancelled', inputs: [] },

  // ── Agent functions ──
  {
    type: 'function',
    name: 'createPool',
    inputs: [
      { name: 'entryFee', type: 'uint256', internalType: 'uint256' },
      { name: 'maxPlayers', type: 'uint256', internalType: 'uint256' },
      { name: 'startTime', type: 'uint256', internalType: 'uint256' },
    ],
    outputs: [{ name: 'poolId', type: 'uint256', internalType: 'uint256' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'startGame',
    inputs: [{ name: 'poolId', type: 'uint256', internalType: 'uint256' }],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'distributePrizes',
    inputs: [
      { name: 'poolId', type: 'uint256', internalType: 'uint256' },
      { name: 'winners', type: 'address[]', internalType: 'address[]' },
      { name: 'prizes', type: 'uint256[]', internalType: 'uint256[]' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'cancelPool',
    inputs: [{ name: 'poolId', type: 'uint256', internalType: 'uint256' }],
    outputs: [],
    stateMutability: 'nonpayable',
  },

  // ── Player functions ──
  {
    type: 'function',
    name: 'joinPool',
    inputs: [
      { name: 'poolId', type: 'uint256', internalType: 'uint256' },
      { name: 'fid', type: 'uint256', internalType: 'uint256' },
    ],
    outputs: [],
    stateMutability: 'payable',
  },
  {
    type: 'function',
    name: 'claimRefund',
    inputs: [{ name: 'poolId', type: 'uint256', internalType: 'uint256' }],
    outputs: [],
    stateMutability: 'nonpayable',
  },

  // ── View functions ──
  {
    type: 'function',
    name: 'getPool',
    inputs: [{ name: 'poolId', type: 'uint256', internalType: 'uint256' }],
    outputs: [
      {
        name: '',
        type: 'tuple',
        internalType: 'struct KOLGamePool.PoolView',
        components: [
          { name: 'id', type: 'uint256', internalType: 'uint256' },
          { name: 'entryFee', type: 'uint256', internalType: 'uint256' },
          { name: 'prizePool', type: 'uint256', internalType: 'uint256' },
          { name: 'maxPlayers', type: 'uint256', internalType: 'uint256' },
          { name: 'playerCount', type: 'uint256', internalType: 'uint256' },
          { name: 'status', type: 'uint8', internalType: 'enum KOLGamePool.PoolStatus' },
          { name: 'startTime', type: 'uint256', internalType: 'uint256' },
          { name: 'createdAt', type: 'uint256', internalType: 'uint256' },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getPoolPlayers',
    inputs: [{ name: 'poolId', type: 'uint256', internalType: 'uint256' }],
    outputs: [{ name: '', type: 'address[]', internalType: 'address[]' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'hasPlayerJoined',
    inputs: [
      { name: 'poolId', type: 'uint256', internalType: 'uint256' },
      { name: 'player', type: 'address', internalType: 'address' },
    ],
    outputs: [{ name: '', type: 'bool', internalType: 'bool' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getRefund',
    inputs: [
      { name: 'poolId', type: 'uint256', internalType: 'uint256' },
      { name: 'player', type: 'address', internalType: 'address' },
    ],
    outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }],
    stateMutability: 'view',
  },

  // ── State variables (auto-generated getters) ──
  {
    type: 'function',
    name: 'owner',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'agent',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'platformFeeBps',
    inputs: [],
    outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'poolCount',
    inputs: [],
    outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'paused',
    inputs: [],
    outputs: [{ name: '', type: 'bool', internalType: 'bool' }],
    stateMutability: 'view',
  },

  // ── Owner functions ──
  {
    type: 'function',
    name: 'setAgent',
    inputs: [{ name: 'newAgent', type: 'address', internalType: 'address' }],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'setPlatformFee',
    inputs: [{ name: 'newFeeBps', type: 'uint256', internalType: 'uint256' }],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'pause',
    inputs: [],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'unpause',
    inputs: [],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'transferOwnership',
    inputs: [{ name: 'newOwner', type: 'address', internalType: 'address' }],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'emergencyWithdraw',
    inputs: [],
    outputs: [],
    stateMutability: 'nonpayable',
  },

  // ── Receive ──
  { type: 'receive', stateMutability: 'payable' },
] as const
