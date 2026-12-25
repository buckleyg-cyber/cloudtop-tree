# The Cloudtop Tree

A fairy adventure up a giant magic tree, with maths, word and general knowledge puzzles at three levels (about Years 1 to 6). There are eleven lands to explore, with 52 places to find, neighbours to help, six big quests with pets to win, letters to deliver, a map and 76 golden acorns, each with a clue. Play alone, or with family on several devices at once. It runs in a browser, on a tablet, phone or computer.

## Playing together

1. On one device, tap the speech button (top right) and choose **Make a code**.
2. On each of the others, tap the same button, type the code and choose **Join**. This only has to be done once.

Up to eight devices can share a code. Everybody keeps their own story, question level and petals. Players can only send ready-made phrases, and only people with the code can join. Do not put a family code in this repository.

## Questions

Over 80 topics across maths, English and general knowledge. Many are hands-on: turning a clock, paying with coins, sorting into baskets, building words from letters, sliding along a number line, colouring fractions, plotting coordinates and matching pairs. Every question allows two tries and explains the answer.

## How it works

- Plain HTML, CSS and JavaScript, with nothing to build. GitHub Pages serves the files as they are.
- Progress is saved in the browser on each device.
- Devices link directly to each other with WebRTC. The free public PeerJS service introduces them to each other, and may relay the link if a direct one is not possible.
- `vendor/` holds [three.js](https://threejs.org) and [PeerJS](https://peerjs.com), both under the MIT licence, and the Andika and Berkshire Swash fonts, under the SIL Open Font Licence.
