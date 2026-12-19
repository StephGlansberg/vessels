// A claim link carries a private key that signs one thing: this mask, for the wallet minting it.
// The domain binds the collection and network (VesselsCollection's EIP-712 "Vessels Claim" v1).
// The key reserves the mint; it holds no funds and controls nothing else.
export function claimData({ chainId, address }, id, minter) {
  return [
    { name: 'Vessels Claim', version: '1', chainId, verifyingContract: address },
    { Claim: [{ name: 'id', type: 'uint256' }, { name: 'minter', type: 'address' }] },
    { id: BigInt(id), minter },
  ]
}
