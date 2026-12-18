// The Wear signature proves a wallet to the Vessels app, for one pairing challenge. It covers the
// wallet, not a mask: the app then reads every mask that wallet holds from the chain. It grants no
// transfer, approval or spending.
export function wearData({ chainId, address }, holder, challenge) {
  if (!/^0x[\da-f]{64}$/i.test(challenge)) throw Error('Open the current pairing link from Vessels.')
  return [
    { name: 'Vessels Wear', version: '2', chainId, verifyingContract: address },
    { Wear: [{ name: 'holder', type: 'address' }, { name: 'challenge', type: 'bytes32' }] },
    { holder, challenge },
  ]
}
