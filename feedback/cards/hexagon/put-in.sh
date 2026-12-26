#!/bin/sh
# Puts the hexagon on the Buttons page of the creature book. Run once, from anywhere; then feedback/book-build/build.sh.
set -e
cd "$(dirname "$0")/../../.."
card=feedback/cards/hexagon book=feedback/book
[ ! -e $book/hexes ] || { echo "the hexagon is there already: this has been run before"; exit 1; }
patch --dry-run -s -p1 < $card/book.patch
cp -R $card/hexes $book/hexes
cp $card/hexes.js $book/hexes.js
cp $card/start-hexagon.png $book/start/hexagon.png
patch -s -p1 < $card/book.patch
echo "in; now run feedback/book-build/build.sh"
