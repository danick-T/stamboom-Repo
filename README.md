# Danick's family tree

This file describes the family and the website built from it (Next.js, in this repository). How to run it is at the end.

The app is called **FamilyBuiler**. Its official logo is `app/apple-icon.png` (the same drawing as `app/icon.svg` and `components/brand/Logo.tsx`). The name is set in one place, `lib/brand.ts`; the logo colours (forest green, leaf greens, peach) are the theme colours in `app/globals.css`.

Danick has confirmed how everyone is connected. Names we don't know yet are listed near the end.

## What we are making

A real website with an interactive family tree, seen from Danick.

- Danick is in the middle, with mom's side on one side and dad's side on the other.
- Clicking a person shows their relation to Danick, for example "Aline is Danick's cousin".
- The line between that person and Danick lights up, so you can see how they are connected.
- You can search for a name, and show the whole family or only one side.
- It works on a phone and on a computer.
- French is the main language. Visitors can switch to Dutch, English or Italian, and the relations are translated too.
- Visitors make an account: first name, last name, a unique **username** (their ID in the app), email, and a password typed twice. Google comes later. They can sign in with their email or their username.
- Everyone builds their own tree on the site: start with your parents, then add grandparents, aunts and uncles (choosing mom's or dad's side), cousins and their children. Each person can have a photo and a short description.
- Friend requests let friends see each other's trees, read only. Search by name or username (a list appears after 3 letters), or by a full email address.
- The design of the tree will change: see `docs/ontwerp-opties.md` for the three options.
- People whose name we don't know yet still get a place in the tree, and adding a name later is easy.

## Danick's parents and grandparents

| Side | Parent | Grandparents |
|---|---|---|
| Mom | Lydie | Mbombo Sita and Amos-rene |
| Dad | William | Grandpa and Mbombo |

## Danick's brothers and sisters

| Parents | Children |
|---|---|
| Lydie and William | Danick, Lydiane, Gaëlle |
| William and his ex, name unknown | Dorise (sister) |
| William and Blandine, his new wife | Hillary, a little sister (name not known yet), William jr. |

## Mom's side (Lydie)

This is the page with Tata Berthe and Tonton Paul.

| Aunt or uncle | Partner | Children (Danick's cousins) | Grandchildren (cousins' children) |
|---|---|---|---|
| Tata Berthe, "Le Général" (Netherlands) | none | none listed | |
| Tata Jeanne (Netherlands) | Tonton Roger | none | |
| Tonton Guy (bled) | not named | Bienvenu, and at least 5 others | Bienvenu and his wife have 4 children: Raëlle and 3 others |
| Tonton Paul (bled) | his wife, name unknown | Erico (France), Petite Mamie (Belgium) | Petite Mamie has 2 children: Lydiane 2 and 1 other |
| Ma So (bled) | her ex | Marie Jo, Nathan | |
| Ma So (same person) | her other partner | Ladjo (real name Marthe) | |
| Famie (Marthe), sister of Lydie | not named | Gracie, Aline, Noemi | |

## Dad's side (William)

This is the page with Tonton Roger and Tata Pauline.

| Aunt or uncle | Partner | Children (Danick's cousins) | Grandchildren (cousins' children) |
|---|---|---|---|
| Tonton Roger and Tata Pauline | each other | Anaïs, Manuella, Aliza | |
| Tata Pauline | not named | Kathy | Kathy's child: Sophie |
| Tata Monique | not named | Tata Grace, partner Tonton Cedric | Keïra, Kalena, Kacey |
| Papa Docta (real name Daniel) and Mama Marie Rose | each other | Enzo's mom, name unknown (listed under Mama Marie Rose) | Enzo |
| Tata Angèle and Papa Pasto | each other | none listed | |
| Michelle's parents, names unknown | each other | Michelle | Isac |

The tontons and tatas on both sides are brothers and sisters of Lydie or William, or their partners.

Tata Grace is Danick's cousin. Danick says "Tata" out of respect, because Grace is much older.

There are two different people called Tonton Roger, one on each side. There are also two called Lydiane: Danick's sister, and Petite Mamie's child, written as "Lydiane 2".

## How the relations work

| Place in the tree | What the website says |
|---|---|
| Lydie, William | Danick's mom, Danick's dad |
| Child of Lydie and William | Danick's brother or sister |
| Child of William and another partner | Danick's brother or sister (never "half-brother" or "half-sister") |
| Blandine | Danick's stepmom, dad's wife |
| Child of a parent's partner, with someone else | Danick's stepbrother or stepsister ("frère/sœur par alliance") |
| Parents of Lydie or William | Danick's grandparent |
| Brother or sister of Lydie or William, or their partner | Danick's aunt or uncle |
| Child of an aunt or uncle | Danick's cousin |
| Partner of a cousin | Danick's cousin's partner |
| Child of a cousin | Danick's cousin's child |
| Papa Docta | Danick's godfather and uncle |

## Names still missing

- Dad's father (now "Grandpa"), and the full name of Dad's mother (now "Mbombo")
- Danick's little sister, child of William and Blandine
- William's ex
- Tonton Paul's wife and Bienvenu's wife
- Ma So's ex and her other partner
- Enzo's mom
- Michelle's parents
- Tonton Guy's other children (at least 5)
- Bienvenu's 3 other children
- Petite Mamie's other child

## For building it later

- Next.js, built on Danick's PC.
- Keep all people in one data file, separate from the design. Each person has an id, a name, a side, their parents and their partners.
- Work out the relation to Danick from those links, so a new person gets the right relation automatically. Special roles such as godfather are added by hand.
- Write the relations separately for each language, because they don't translate word for word. For example, "cousin" is "cousin" or "cousine" in French, and "neef" or "nicht" in Dutch. That means each person also needs a gender in the data file.
- Check the account on the server, so the names never reach someone who isn't approved. Keep secrets out of the code, and keep the site out of search engines.
- The private and joking remarks from the handwritten notes stay off the website unless Danick wants them.

## Who is the blood relative in each couple

Danick confirmed: Tata Jeanne (Lydie's sister), Tonton Roger on dad's side (William's brother; Tata Pauline is his partner), Papa Docta (William's brother) and Tata Angèle (William's sister). Enzo's mom is Mama Marie Rose's child from another relationship, and Kathy is Tata Pauline's child. For Michelle's parents it is not known yet which one is William's brother or sister.

## The website

### Run it on your PC

```
npm install
cp .env.example .env.local      # then fill in BETTER_AUTH_SECRET, BETTER_AUTH_URL and ADMIN_EMAIL
npm run db:migrate              # creates the local database in .data/
npm run dev                     # open http://localhost:3000
```

Without `DATABASE_URL`, a local database is used. Without `GMAIL_USER`/`GMAIL_APP_PASSWORD` (or `RESEND_API_KEY`), emails (confirmation links, password reset) are printed in the terminal. Without Google keys, there is no Google button.

`npm test` checks the relations, adding relatives, the sides, input checks, the translations, the tree layout and the access rules.

### Navigation

The top bar has **Mon arbre** (`/`, your tree), **Membres de la famille** (`/family`: everyone in your tree, with a search and filters for mom's and dad's side; click someone to open them in the tree), **Amis** (`/friends`) and **Arbres partagés** (`/shared`: other people's trees you are in, and invitations to accept). The badges count friend requests and tree invitations. The name search in the bar only shows on a tree. Admins see **Gérer les comptes** and **Amis**.

The tree has three views: **Arbre illustré** (a drawn tree, as in `docs/style7.png`; more than three aunts/uncles or brothers/sisters on one side go under "+N"), **Vue centrée** and **Arbre complet**. The site remembers the last one you used.

All three views use the same data and the same signs:

- **Colours** (`lib/kin.ts`): each generation has its own colour (grandparents amber, parents violet, your generation blue, children green, grandchildren rose). Inside a generation the shade shows the link: strong for blood family, teal for half brothers and sisters, light for the stepfamily, soft for partners and pale with a dashed border for exes. In **Arbre complet** the stripe on the left of a card shows the side (mom, dad, own family), faint bands name each generation, and a legend (bottom left) explains everything.
- **♥** between a couple, a **broken heart** for exes. A **white dove** for someone who has passed away (tick "Cette personne est décédée" under **Modifier**).

**Parents:** under **Modifier** → **Parents** you choose a person's real father and mother. Example: Kian is Gert's son with his ex → choose Gert and the ex, and every view shows them above Kian. When you add a child to someone with a partner, you always choose the other parent yourself. When you add a brother or sister, you choose whether they have the same two parents or only mom's or dad's side (and, optionally, their other parent).

### Add a name or a person

On the site: click a person → **Modifier**, or use **+ Ajouter quelqu'un** (top right of the tree). The relation and the side (mom/dad) are worked out automatically. Missing people in between (for an aunt: the grandparents) are added as "Nom inconnu".

Photos are made small in the browser (max 480 px) and kept in the database. Only the owner of the tree and their friends can open them.

### Friends

**Amis** (`/friends`): type at least 3 letters of a name or @username and pick someone from the list, or type a full email address, then send a request. Emails are never shown in the list. Once accepted, both can see each other's tree (read only). The other person gets an email.

### Usernames

Every account has a unique username (3 to 30 of a–z, 0–9, `_` and `.`, stored in lowercase). Accounts made before usernames existed are sent to **Profil** (`/profile`) to choose one on their next visit; the same page changes it later.

### Family members in your tree

A relative can join your tree **as the person they are in it**. Open the person and choose **Inviter dans l'arbre**:

- **Lien**: a link to send (WhatsApp, mail…). It works once and for 14 days. Whoever opens it logs in or makes an account and confirms "Oui, c'est moi". Only a scrambled copy (hash) of the link is stored.
- **Nom d'utilisateur**: search the account; they get an email and accept on **Arbres partagés**.

A linked person shows the account's **profile picture** (or initials when there is none) and its profile info (age, school, town, a few words). The name you gave stays. The photo you chose is kept and comes back if you unlink the account.

Rights: everyone starts with **Lecture** (view). You can give **Modification** (edit): they may then add and change people and photos, but only you delete people, send invitations, change rights or unlink accounts. Members find your tree under **Arbres partagés**, where they can also leave it.

### Profile

**Profil** (`/profile`) has an optional part **À propos de moi**: a profile picture, birth date (others only see the age), school, town (no exact address) and a few words. Nothing of it is asked when signing up.

### Manage accounts

Sign in with an admin account: you land on **Gérer les comptes** (`/admin`). You can block an account; it is signed out right away. An admin has no family tree of their own and only sees the trees of friends.

The `ADMIN_EMAIL` account becomes admin when it signs up. To change someone's role:

```
npx tsx scripts/set-role.ts <email>            # show the role
npx tsx scripts/set-role.ts <email> admin      # make admin
npx tsx scripts/set-role.ts <email> member     # make a normal user
```

A new user can also click **Continuer sans arbre** on the welcome screen and make their tree later.

### The first family (one time)

Danick's family from before is in `tests/fixtures/danick-family.ts`. To put it in the database as the tree of one account (which must exist already):

```
npx tsx scripts/import-family.ts <email of the account>
```

It does nothing if that account already has a tree.

### Put it online (Vercel)

1. Create a Neon Postgres database (Vercel → Storage → Neon) and copy its URL into `DATABASE_URL`.
2. Add the variables from `.env.example` in Vercel → Settings → Environment Variables (`BETTER_AUTH_URL` = the site address).
3. Run `npm run db:migrate` once with `DATABASE_URL` set to the Neon URL.
4. Google login: in Google Cloud Console create an OAuth client (web) with redirect URI `https://<site>/api/auth/callback/google` (and `http://localhost:3000/api/auth/callback/google` for your PC).
5. Emails: in your Google account turn on 2-Step Verification, create an App password ("Stamboom") and set `GMAIL_USER` and `GMAIL_APP_PASSWORD`. Mails are then sent from that Gmail address to anyone (about 500 a day). Resend is the alternative once you own a domain.
