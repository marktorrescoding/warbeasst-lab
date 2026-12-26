#!/bin/sh
# Puts the redrawn lab on "The lab" page of the creature book. Run once, from anywhere; then feedback/book-build/build.sh.
set -e
cd "$(dirname "$0")/../../.."
card=feedback/cards/lab-3 book=feedback/book ui=feedback/book-build/t2/game-make/src/ui
! grep -q making-choice-3 $book/things.js || { echo "the lab is in already: this has been run before"; exit 1; }
cmp -s $book/making.js feedback/cards/lab-2/making.js || { echo "making.js in the book has changed since this card was made; ask the game designer"; exit 1; }
cmp -s $ui/brew.ts feedback/cards/lab-2/brew.ts || { echo "brew.ts has changed since this card was made; ask the game designer"; exit 1; }
patch --dry-run -s -p1 < $card/things.patch
cp $card/making.js $book/making.js
cp $card/brew.ts $ui/brew.ts
cp $card/start-lab.png $book/start/lab.png
patch -s -p1 < $card/things.patch
echo "in; now run feedback/book-build/build.sh"
