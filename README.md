# Danick's family tree

This file describes the family and the website we will build from it. The website comes later, on Danick's PC, with Next.js.

Danick has confirmed how everyone is connected. Names we don't know yet are listed near the end.

## What we are making

A real website with an interactive family tree, seen from Danick.

- Danick is in the middle, with mom's side on one side and dad's side on the other.
- Clicking a person shows their relation to Danick, for example "Aline is Danick's cousin".
- The line between that person and Danick lights up, so you can see how they are connected.
- You can search for a name, and show the whole family or only one side.
- It works on a phone and on a computer.
- French is the main language. Visitors can switch to Dutch, English or Italian, and the relations are translated too.
- Only family can open it, with a password.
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
- Check the password on the server, so the names never reach someone who hasn't entered it. Keep the password out of the code, and keep the site out of search engines.
- The private and joking remarks from the handwritten notes stay off the website unless Danick wants them.
