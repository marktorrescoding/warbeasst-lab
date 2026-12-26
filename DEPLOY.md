# Putting the game online at Render

One web service runs the page, the saves and the fights. One database keeps the players. Both are on the free plan.
Everything is set up in `render.yaml`; you only connect the repo and press a button.

## The first time

1. Go to https://dashboard.render.com and sign in with GitHub. Render's pages do not say whether it asks for a card.
2. Press **New**, then **Blueprint**.
3. Press **Connect** beside `dogwolfshittyboy`. If it is not in the list, let Render see the repo first; it offers the link.
4. Give it any name. For the **branch** choose `redesign`: that is where the game is, not `main`.
5. Render lists one web service and one database, both free. Press **Deploy Blueprint**.
6. Open the web service `dogwolfshittyboy` and wait until it says it is live. The first build takes a few minutes.
7. Its address is at the top of that page, something like `https://dogwolfshittyboy.onrender.com`. That is the game. Send it to your cousins.

Try it once: type a name, choose a password, play. Open the address on your phone, type the same name and password, and your game is there.

## A new version

Nothing goes out by itself when somebody pushes. Open the web service and press **Manual Deploy**, then **Deploy latest commit**.
Fights that are on at that moment end, with no winner. Players, saves and animals stay.
Only a change to `render.yaml` itself is taken over at once; you can turn that off under the Blueprint's **Settings**, **Auto Sync**.

## What the free plan does

- **It falls asleep** after 15 minutes without anybody. The next person waits about a minute; the page says so.
- **It can start again at any time.** Then fights that are on end, with no winner. Nothing else is lost.
- **It is slow.** An animal that has just won may take a minute before it shows under Battle.
- **The database is deleted after 30 days.** This is the important one. Render keeps it 14 days longer, but switched off, and then every player, save and animal is gone. **Put the date in your calendar on the day you deploy.**

## Before the 30 days are over

These steps are written from Render's pages and have not been tried there yet. Try them early, while there is time.

The simple way: open the database `dogwolfshittyboy-players` and move it to a paid plan. Everything stays, and nothing else changes. The price is shown there.

The free way: copy everything into a new free database. This needs `pg_dump`, `pg_restore` and `psql` on your Mac (`brew install libpq`, and then follow the line it prints about PATH).

1. On the database's page, under **Networking**, add your own address, so your Mac may reach it.
2. Copy the **External Database URL** and run, with that address between the quotes:
   `pg_dump --no-owner -Fc 'ADDRESS' > players.dump`
3. Look that `players.dump` is there and is not empty. Only then delete the old database: there can be only one free one.
4. Open the Blueprint and press **Manual sync**. It makes a new, empty database.
5. Add your address there too, copy the new External Database URL and run:
   `pg_restore --no-owner --clean --if-exists -d 'NEW ADDRESS' players.dump`
6. Press **Manual Deploy** on the web service. Take your address out of **Networking** again.

A Claude session can do this with you. Never put the address of the database into a chat, a file or the repo: it holds its password.

## Somebody forgot their password

These steps have not been tried at Render yet either.

Nobody can look it up, not even you: only a scrambled form of it is kept. You can give them a new one.

1. Add your own address under **Networking** on the database's page, and copy the **External Database URL**.
2. In the `dogwolfshittyboy` folder run `npm ci --prefix server` once, and then, with that address and their name:
   `DATABASE_URL='ADDRESS?sslmode=require' node server/password.ts mark newpassword`
3. Take your address out of **Networking** again.

## Moving somewhere else later

Nothing here is made for Render alone. Any computer with Node 26 and a Postgres database will do:

```
npm ci --prefix game && VITE_SAVES=/ npm run build --prefix game
npm ci --omit=dev --prefix server
DATABASE_URL='...' PORT=10000 node server/main.ts
```

Move the data with `pg_dump` and `pg_restore` as above. It has to be reached over https, or browsers do not keep players signed in safely.

## Trying it on your own Mac

`VITE_SAVES=/ npm run build --prefix game`, then `MEMORY=yes PORT=8950 node server/main.ts`, then open http://localhost:8950.
Without a database everything is forgotten when it stops.
