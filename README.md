# Saraf Counter

You run one jewellery counter in Saraf Bazar for seven market days before the wedding season. People bring old bangles, chains, rings, coins and bills. You weigh each piece, check its purity, read the bill if there is one, and decide what to pay. Some customers are honest. Some hope you won't check.

## Run it

The game is plain HTML, canvas and JavaScript with no build step and no network calls.

Open `index.html` in Chrome, Edge or Firefox. If your browser blocks local fonts or storage when opening files directly, serve the folder instead:

```
cd opengame-saraf-counter
python3 -m http.server 8000
```

Then open http://localhost:8000. The window scales to fit the browser.

## How a day goes

1. Morning. The rate board shows today's gold rate. Set your buying margin from 2% to 18%. A thin margin keeps customers happy and brings regulars back. A fat margin earns more per piece, but more people walk to the next shop.
2. Customers come one at a time with a piece and an asking price. Tests cost shop minutes, and each customer has a patience bar. When it runs out they leave.
3. Offer a price, pay their asking price, or refuse. A customer may push back once on a low offer.
4. At 6 pm the till closes. The ledger shows what each piece was really worth and which calls went wrong. Bought gold goes to the melter overnight at its true gold value, less a 2% refining cut.
5. Each evening you can buy one upgrade: an electronic scale, a jeweller's loupe, a rate board for the door, or an apprentice who checks bills.
6. After day 7 you get the season result: cash, profit, reputation, wrong calls, misread bills and a score.

## Tricks

Plated brass shows up from day 1. Later in the week you also meet bills that fold making charges or a wastage line into the price, bills that claim a higher karat than the piece, stones counted as gold weight, bangles filled with lac, pieces with a brass core, and customers in a hurry who don't want you to test anything.

## Controls

| Key | Action |
| --- | --- |
| Mouse | Click any button, drag the margin slider |
| 1 | Weigh on the scale |
| 2 | Touchstone |
| 3 | Acid test |
| 4 | Read the bill (press again to put it down) |
| 5 | Check the back, or use the loupe once you own one |
| Up / Down | Change your offer |
| C or Enter | Make the offer |
| A | Pay the asking price |
| R | Refuse |
| Enter | Open the shutter, next customer, next morning |
| H | Help |
| 1 to 4 | In the evening, buy that upgrade |
| M | Mute or unmute sound and music |
| Esc | Menu |

Day 1 starts with three fixed customers and short tips that walk through weighing, testing, the bill and the plated ring.

## Saves

Progress is saved in the browser's localStorage after every action. The title screen offers Continue when a season is in progress.

## Files

- `index.html`, `css/style.css`
- `js/rules.js` holds the game rules and has no drawing code, so node can test it
- `js/game.js` draws the screens and handles input
- `js/art.js` draws the shop, customers, pieces and tool effects with canvas paths
- `js/sound.js` makes the sound cues and the tanpura and market music bed with WebAudio
- `fonts/` has Noto Sans Devanagari and Noto Serif Devanagari (SIL Open Font License)
- `tests/rules.test.js` runs with `node --test tests/rules.test.js`
- `media/` has the gameplay video, GIF and screenshots

## Notes

All rates, prices and percentages are game numbers. They are not real market or legal rates.
