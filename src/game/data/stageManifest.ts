export interface StageManifestEntry {
  id: string;
  title: string;
  flavor: string;
  path: string;
}

export const stageManifest: StageManifestEntry[] = [
  {
    id: 'stage-001',
    title: 'Counter Warmup',
    flavor: 'Learn reveal order with a hidden bowl.'
  },
  {
    id: 'stage-002',
    title: 'Pantry Latch',
    flavor: 'Unlock a jar and expose a bonus note.'
  },
  {
    id: 'stage-003',
    title: 'Desk Tangle',
    flavor: 'Clear blockers and remove a linked pair.'
  },
  {
    id: 'stage-004',
    title: 'Supply Drawer',
    flavor: 'Free the key, clear the linked tape set, and open the pouch.'
  },
  {
    id: 'stage-005',
    title: 'Rinse Rack',
    flavor: 'Break the wash pair, reveal the key, and finish the shelf.'
  },
  {
    id: 'stage-006',
    title: 'Packing Pair',
    flavor: 'Reveal the key, break the tape pair, and unlock the jar.'
  },
  {
    id: 'stage-007',
    title: 'Tea Stack',
    flavor: 'Uncover two hidden tea pieces in the right order.'
  },
  {
    id: 'stage-008',
    title: 'Divider Draft',
    flavor: 'Work around the divider and open the pouch.'
  },
  {
    id: 'stage-009',
    title: 'Pocket Sort',
    flavor: 'Reveal the key with a dual-cover clear and finish the jar.'
  },
  {
    id: 'stage-010',
    title: 'Final Shelf',
    flavor: 'Combine blocker, link, reveal, and lock for the final board.'
  },
  {
    id: 'stage-011',
    title: 'Drying Relay',
    flavor: 'Break the wash pair, reveal the bowl, and open the drying jar.'
  },
  {
    id: 'stage-012',
    title: 'Divider Bundle',
    flavor: 'Peel the stacked cover, clear the cut pair, and unlock the pouch.'
  },
  {
    id: 'stage-013',
    title: 'Tea Cascade',
    flavor: 'Chain three reveals in a row before you finish the locked jar.'
  },
  {
    id: 'stage-014',
    title: 'Travel Pocket',
    flavor: 'Free the button card, open the pouch, and pull out the hidden keyring.'
  },
  {
    id: 'stage-015',
    title: 'Grand Tidy',
    flavor: 'Finish this set with a stacked reveal, a linked pair, and a double lock.'
  },
  {
    id: 'stage-016',
    title: 'Latch Circuit',
    flavor: 'Peel the cover stack, open the pouch, and finish the double-lock jar.'
  },
  {
    id: 'stage-017',
    title: 'Rinse Archive',
    flavor: 'Run the reveal chain, clear the wash pair, and open the late jar.'
  },
  {
    id: 'stage-018',
    title: 'Divider Parcel',
    flavor: 'Work around the divider, free the card stack, and unlock the travel jar.'
  },
  {
    id: 'stage-019',
    title: 'Tea Vault',
    flavor: 'Open the tea stack in order, then finish the paired lock at the end.'
  },
  {
    id: 'stage-020',
    title: 'Grand Circuit',
    flavor: 'Finish the new set with a reveal stack, a linked pair, and a double-lock finale.'
  },
  {
    id: 'stage-021',
    title: 'Shelf Relay',
    flavor: 'Split the reveal routes, clear the wash pair, and open the double-lock jar.'
  },
  {
    id: 'stage-022',
    title: 'Divider Ledger',
    flavor: 'Peel the card stack, break the cut pair, and unlock the travel jar.'
  },
  {
    id: 'stage-023',
    title: 'Tea Archive',
    flavor: 'Open the plate chain, break the side pair, and finish the paired lock.'
  },
  {
    id: 'stage-024',
    title: 'Pocket Lattice',
    flavor: 'Run the notebook stack, crack the wash pair, and clear the banked jar.'
  },
  {
    id: 'stage-025',
    title: 'Archive Crown',
    flavor: 'Untangle both routes, bank the card, and finish the final double lock.'
  }
].map((entry) => ({
  ...entry,
  path: `/stages/${entry.id}.json`
}));
