#!/bin/sh
# Puts the stars on the Buttons page of the creature book. Run once, from anywhere; then feedback/book-build/build.sh.
set -e
cd "$(dirname "$0")/../../.."
card=feedback/cards/stars book=feedback/book
[ ! -e $book/stars ] || { echo "stars is there already: this has been run before"; exit 1; }
patch --dry-run -s -p1 < $card/book.patch
cp -R $card/stars $book/stars
cp $card/stars.js $book/stars.js
cp $card/start-stars.png $book/start/stars.png
patch -s -p1 < $card/book.patch
echo "in; now run feedback/book-build/build.sh"
