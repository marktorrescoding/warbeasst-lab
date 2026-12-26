#!/bin/sh
# Puts the online pages on the Buttons page of the creature book. Run once, from anywhere; then feedback/book-build/build.sh.
set -e
cd "$(dirname "$0")/../../.."
card=feedback/cards/online book=feedback/book
[ ! -e $book/online ] || { echo "the online pages are there already: this has been run before"; exit 1; }
patch --dry-run -s -p1 < $card/book.patch
cp -R $card/online $book/online
cp $card/online.js $book/online.js
cp $card/start-online.png $book/start/online.png
patch -s -p1 < $card/book.patch
echo "in; now run feedback/book-build/build.sh"
