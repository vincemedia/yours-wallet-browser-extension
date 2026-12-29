import { beforeEach, expect, test } from 'bun:test';
import { useApp } from './app-store';
import { liveAccount } from '../use-account';

const state = useApp.getState;
beforeEach(() => state().reset());
function deck(id: string) {
  const s = state();
  return liveAccount(id, { ...s, made: s.madeDecks });
}

test('Switching decks keeps folders, offers and listings separate', () => {
  const s = state();
  const id = s.createFolder('On display');
  const card = [...deck('flexfolio').ownedIds][0];
  s.fileInFolder(id, [card], true);
  s.listItem(card, 1);
  s.makeOffer({ collection: 'champions', price: 1 });
  s.setAccount('trading');
  s.renameFolder(id, 'Changed');
  s.deleteFolder(id);
  s.cancelListing(state().myListings[0].id);
  s.cancelOffer(state().myOffers[0].id);
  expect(state().folders.find((f) => f.id === id)).toMatchObject({
    name: 'On display',
    accountId: 'flexfolio',
    items: [card],
  });
  expect(state().myListings[0]?.accountId).toBe('flexfolio');
  expect(state().myOffers[0]?.accountId).toBe('flexfolio');
});

test('Moving an item out and back restores ownership and clears stale listings and folder covers', () => {
  const s = state();
  const [first, second] = [...deck('flexfolio').ownedIds];
  const folder = s.createFolder('Shelf');
  s.fileInFolder(folder, [first, second], true);
  s.listItem(first, 1);
  s.move('flexfolio', 'trading', [first]);
  expect(deck('trading').ownedIds.has(first)).toBe(true);
  expect(deck('flexfolio').ownedIds.has(first)).toBe(false);
  expect(state().folders.find((f) => f.id === folder)?.coverId).toBe(second);
  expect(state().myListings).toHaveLength(0);
  s.move('trading', 'flexfolio', [first]);
  expect(deck('flexfolio').ownedIds.has(first)).toBe(true);
  expect(deck('trading').ownedIds.has(first)).toBe(false);
});

test('First token deposit appears in a new deck and its balance can return to zero', () => {
  const s = state();
  const id = s.addDeck('Trading');
  s.moveCash('flexfolio', id, 'fire', 5);
  expect(deck(id).assets.find((a) => a.id === 'fire')?.balance).toBe(5);
  s.moveCash(id, 'flexfolio', 'fire', 5);
  expect(deck(id).assets.find((a) => a.id === 'fire')?.balance).toBe(0);
  expect(deck('flexfolio').assets.find((a) => a.id === 'fire')?.balance).toBe(4820);
});

test('Hiding shipped decks leaves a created deck active and never hides the last deck', () => {
  const s = state();
  const id = s.addDeck('My new deck');
  for (const old of ['trading', 'watchlist', 'flexfolio']) s.forgetDeck(old);
  expect(state().activeAccountId).toBe(id);
  s.forgetDeck(id);
  s.setAccount('flexfolio');
  expect(state().activeAccountId).toBe(id);
  expect(state().forgotten).not.toContain(id);
});

test('A pass can be redeemed only once, including after moving decks', () => {
  const s = state();
  s.redeemPass('flexfolio', 'demo-pass');
  s.redeemPass('trading', 'demo-pass');
  expect(state().log.filter((e) => e.kind === 'redeem')).toHaveLength(1);
});
